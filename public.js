
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const cfg = window.SEMPRE_EM_BUSCA_CONFIG;
const supabase = createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);

const categoryFilters = document.querySelector('#categoryFilters');
const productsGrid = document.querySelector('#productsGrid');
const featuredProducts = document.querySelector('#featuredProducts');
const featuredBlock = document.querySelector('#featuredBlock');
const emptyState = document.querySelector('#emptyState');
const productsTitle = document.querySelector('#productsTitle');
const productsSubtitle = document.querySelector('#productsSubtitle');

let products = [];
let categories = [];
let currentCategory = 'all';

const money = value =>
  value === null || value === undefined || value === ''
    ? ''
    : Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#039;'
  }[c]));
}

function productCard(p) {
  const image = p.image_url
    ? `<img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy">`
    : `<div class="placeholder">Sempre em Busca</div>`;

  return `
    <article class="produto">
      <div class="produto-img">${image}</div>
      <div class="produto-info">
        <span class="produto-cat">${escapeHtml(p.seb_categories?.name || 'Achado')}</span>
        <h3>${escapeHtml(p.name)}</h3>
        <p>${escapeHtml(p.description || '')}</p>
        <div class="produto-rodape">
          <strong>${money(p.price)}</strong>
          <a class="btn-oferta" href="${escapeHtml(p.affiliate_url)}" target="_blank" rel="nofollow sponsored noopener">Ver oferta</a>
        </div>
      </div>
    </article>`;
}

function renderCategories() {
  categoryFilters.innerHTML = `<button class="chip ativo" data-category="all">🔥 Todos os achados</button>` +
    categories.map(c => `<button class="chip" data-category="${c.id}">${escapeHtml(c.name)}</button>`).join('');

  categoryFilters.querySelectorAll('.chip').forEach(btn => {
    btn.addEventListener('click', () => {
      currentCategory = btn.dataset.category;
      categoryFilters.querySelectorAll('.chip').forEach(x => x.classList.remove('ativo'));
      btn.classList.add('ativo');
      renderProducts();
    });
  });
}

function renderProducts() {
  const filtered = currentCategory === 'all'
    ? products
    : products.filter(p => String(p.category_id) === String(currentCategory));

  const featured = filtered.filter(p => p.is_featured);
  const regular = filtered.filter(p => !p.is_featured);

  const cat = categories.find(c => String(c.id) === String(currentCategory));
  productsTitle.textContent = cat ? cat.name : 'Achados de hoje';
  productsSubtitle.textContent = `${filtered.length} ${filtered.length === 1 ? 'achado publicado' : 'achados publicados'}`;

  if (featured.length) {
    featuredBlock.classList.remove('hidden');
    featuredProducts.innerHTML = featured.map(productCard).join('');
  } else {
    featuredBlock.classList.add('hidden');
    featuredProducts.innerHTML = '';
  }

  productsGrid.innerHTML = regular.map(productCard).join('');
  emptyState.classList.toggle('hidden', filtered.length !== 0);
}

async function load() {
  const [{ data: cats, error: catError }, { data: prods, error: prodError }] = await Promise.all([
    supabase.from('seb_categories').select('*').eq('is_active', true).order('sort_order').order('name'),
    supabase.from('seb_products')
      .select('*, seb_categories(name)')
      .eq('is_active', true)
      .order('is_featured', { ascending: false })
      .order('sort_order')
      .order('created_at', { ascending: false })
  ]);

  if (catError || prodError) {
    productsSubtitle.textContent = 'Não foi possível carregar os achados agora.';
    console.error(catError || prodError);
    return;
  }

  categories = cats || [];
  products = prods || [];
  renderCategories();
  renderProducts();
}

load();
