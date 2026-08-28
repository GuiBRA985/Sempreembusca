# Sempre em Busca — versão 2

Esta versão possui:

- página pública dinâmica;
- painel `admin.html` com login;
- cadastro, edição, exclusão e ocultação de produtos;
- produto em destaque;
- cadastro, edição, ativação/desativação e exclusão de categorias;
- filtro por categoria na página pública;
- banco e segurança via Supabase.

## 1. Criar/configurar o Supabase

Crie um projeto no Supabase.

No painel do Supabase, abra **SQL Editor**, cole todo o conteúdo de `supabase.sql` e execute.

## 2. Criar a conta da Carol

No Supabase abra **Authentication > Users** e crie um usuário com e-mail e senha.

Depois copie o UUID desse usuário e rode no SQL Editor:

```sql
insert into public.admin_profiles (user_id)
values ('COLE-O-UUID-AQUI');
```

Somente usuários que estiverem em `admin_profiles` conseguem alterar produtos e categorias.

## 3. Ligar o site ao Supabase

No Supabase abra **Project Settings > API** e copie:

- Project URL;
- chave `anon` / `publishable` pública.

Abra `config.js` e substitua:

```js
supabaseUrl: 'https://SEU-PROJETO.supabase.co',
supabaseAnonKey: 'SUA_CHAVE_ANON_PUBLICA'
```

Nunca coloque `service_role` no site.

## 4. Publicar

Envie todos estes arquivos para o mesmo repositório/pasta do GitHub Pages:

- `index.html`
- `style.css`
- `public.js`
- `admin.html`
- `admin.css`
- `admin.js`
- `config.js`

O arquivo `supabase.sql` não precisa ficar publicado; ele serve para configurar o banco.

O painel ficará em:

`https://seu-dominio/admin.html`

## Como a Carol usa

1. Entra em `admin.html`.
2. Clica em **+ Novo produto**.
3. Cola o link de afiliada do Mercado Livre.
4. Preenche nome, preço, categoria, imagem e descrição.
5. Marca **Destaque** se quiser.
6. Salva.

A página pública atualiza diretamente pelo banco, sem editar HTML.

## Observação sobre links do Mercado Livre

Nesta versão, colar o link de afiliada não extrai automaticamente nome, preço e imagem. O painel recebe o link e a Carol preenche os demais campos. Fazer preenchimento automático normalmente exige uma integração do lado do servidor/API, pois uma página estática no navegador encontra bloqueios de CORS e mudanças frequentes no HTML do marketplace.
