// Local backend for VaporSpace.
// When no Base44 app id is set, the whole app runs in the browser:
// auth, canvases, shared workspaces and content generation all work offline
// and persist in localStorage.

import { demoPayload, starterElements } from '@/components/canvas/demoContent';

export const isLocalMode = !import.meta.env.VITE_BASE44_APP_ID;

const PREFIX = 'vapor_local_';
const read = (key, fallback) => {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {}
};
const uid = (prefix) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const clone = (value) => JSON.parse(JSON.stringify(value));

// ---------------------------------------------------------------- auth

const DEMO_USER = {
  id: 'local-user',
  full_name: 'Local Explorer',
  email: 'explorer@vapor.space',
  role: 'user',
  credit_balance: 500,
  plan_tier: 'pro',
  mode_preference: 'live',
  onboarding_completed: true,
};

const currentUser = () => ({ ...DEMO_USER, ...read('user', {}) });
const updateMe = async (patch = {}) => {
  const next = { ...currentUser(), ...patch };
  write('user', next);
  return next;
};

// ---------------------------------------------------------------- seed data

const seedWorkspaces = () => {
  const el = (type, payload, x, y, w, h, z) => ({ type, payload, x_pos: x, y_pos: y, width: w, height: h, z_index: z });
  const flow = clone(demoPayload.flowchart);
  const erd = clone(demoPayload.database_erd);
  const stack = clone(demoPayload.tech_stack);
  const landing = clone(demoPayload.landing_page);
  const deck = clone(demoPayload.presentation);
  const ad = clone(demoPayload.ad_creative);
  const note = clone(demoPayload.text_note);
  return [
    {
      id: 'ws_onboarding',
      title: 'SaaS onboarding flow',
      description: 'Sign-up to first value: onboarding flowchart, landing page and the growth tech stack.',
      tags: ['saas', 'onboarding', 'growth'],
      visibility: 'public',
      author_name: 'Amara Chen',
      like_count: 128,
      fork_count: 24,
      created_date: '2026-11-02T09:00:00Z',
      elements_data: [
        el('flowchart', { ...flow, title: 'Onboarding flow' }, 80, 80, 560, 300, 1),
        el('landing_page', landing, 720, 80, 420, 380, 2),
        el('tech_stack', stack, 120, 460, 460, 280, 3),
      ],
    },
    {
      id: 'ws_storefront',
      title: 'Storefront data model',
      description: 'Customers, products, orders and payments with a checkout flow to match.',
      tags: ['ecommerce', 'erd', 'payments'],
      visibility: 'public',
      author_name: 'Dhruv Patel',
      like_count: 96,
      fork_count: 17,
      created_date: '2026-11-18T09:00:00Z',
      elements_data: [
        el('database_erd', { ...erd, title: 'Storefront schema' }, 80, 80, 460, 380, 1),
        el('flowchart', { ...flow, title: 'Checkout flow' }, 620, 100, 520, 300, 2),
        el('ad_creative', ad, 140, 520, 420, 260, 3),
      ],
    },
    {
      id: 'ws_pitch',
      title: 'Launch story deck',
      description: 'Pitch narrative, ad copy and landing page for a product launch week.',
      tags: ['launch', 'marketing', 'pitch'],
      visibility: 'public',
      author_name: 'Mei Ling Tan',
      like_count: 74,
      fork_count: 11,
      created_date: '2026-12-04T09:00:00Z',
      elements_data: [
        el('presentation', { ...deck, title: 'Launch week' }, 80, 80, 420, 340, 1),
        el('ad_creative', ad, 560, 100, 420, 260, 2),
        el('landing_page', landing, 240, 480, 420, 360, 3),
      ],
    },
    {
      id: 'ws_arch',
      title: 'API platform blueprint',
      description: 'Request lifecycle, service schema and the notes that explain the trade-offs.',
      tags: ['architecture', 'backend', 'api'],
      visibility: 'public',
      author_name: 'Jonas Weber',
      like_count: 61,
      fork_count: 9,
      created_date: '2026-12-12T09:00:00Z',
      elements_data: [
        el('flowchart', flow, 80, 80, 540, 300, 1),
        el('database_erd', erd, 680, 80, 440, 380, 2),
        el('text_note', note, 160, 460, 420, 240, 3),
      ],
    },
  ];
};

// ---------------------------------------------------------------- entities

function makeEntity(name, seed) {
  const load = () => {
    let items = read('db_' + name, null);
    if (!Array.isArray(items)) {
      items = seed ? seed() : [];
      write('db_' + name, items);
    }
    return items;
  };
  const save = (items) => write('db_' + name, items);
  const matches = (item, q) => Object.entries(q || {}).every(([k, v]) => item[k] === v);
  return {
    filter: async (q = {}, sort = '', limit = 100) => {
      let items = load().filter((it) => matches(it, q));
      if (sort) {
        const desc = sort.startsWith('-');
        const field = desc ? sort.slice(1) : sort;
        items = [...items].sort((a, b) => {
          const av = a[field] ?? '';
          const bv = b[field] ?? '';
          return (av > bv ? 1 : av < bv ? -1 : 0) * (desc ? -1 : 1);
        });
      }
      return items.slice(0, limit);
    },
    create: async (data) => {
      const items = load();
      const now = new Date().toISOString();
      const item = { id: uid(name), created_date: now, updated_date: now, ...data };
      items.push(item);
      save(items);
      return item;
    },
    bulkCreate: async (list = []) => {
      const items = load();
      const now = new Date().toISOString();
      const out = list.map((d) => ({ id: uid(name), created_date: now, updated_date: now, ...d }));
      items.push(...out);
      save(items);
      return out;
    },
    update: async (id, patch = {}) => {
      const items = load();
      const i = items.findIndex((x) => x.id === id);
      if (i < 0) return { id, ...patch };
      items[i] = { ...items[i], ...patch, updated_date: new Date().toISOString() };
      save(items);
      return items[i];
    },
    delete: async (id) => {
      save(load().filter((x) => x.id !== id));
      return { ok: true };
    },
    deleteMany: async (q = {}) => {
      save(load().filter((it) => !matches(it, q)));
      return { ok: true };
    },
  };
}

// ---------------------------------------------------------------- local generation

const stop = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'about', 'make', 'build', 'create', 'design', 'generate', 'need', 'want', 'please', 'using', 'app', 'application']);
const keywords = (prompt) =>
  String(prompt || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stop.has(w));

const titleOf = (prompt, fallback) => {
  const w = keywords(prompt).slice(0, 5);
  if (!w.length) return fallback;
  return w.map((x) => x[0].toUpperCase() + x.slice(1)).join(' ');
};

const has = (words, list) => list.some((k) => words.includes(k));

const FLOWS = {
  auth: ['Visitor opens the app', 'Enters email and password', 'Verify credentials', 'Create session token', 'Open dashboard'],
  checkout: ['Cart reviewed', 'Enter delivery details', 'Choose payment', 'Charge and confirm', 'Send receipt and ship order'],
  upload: ['File selected', 'Check type and size', 'Upload to storage', 'Scan and index', 'Show result to user'],
  ai: ['User sends a prompt', 'Build prompt with context', 'Call the model', 'Validate the output', 'Render result on canvas'],
  search: ['User types a query', 'Parse and expand the query', 'Search the index', 'Rank the matches', 'Return results'],
  default: ['Request arrives', 'Validate the payload', 'Run business logic', 'Store the result', 'Return the response'],
};

const flowKey = (words) => {
  if (has(words, ['login', 'auth', 'sign', 'signup', 'register', 'password', 'session', 'user'])) return 'auth';
  if (has(words, ['checkout', 'payment', 'order', 'cart', 'stripe', 'shop', 'store', 'ecommerce', 'buy'])) return 'checkout';
  if (has(words, ['upload', 'file', 'image', 'photo', 'import', 'ingest', 'media'])) return 'upload';
  if (has(words, ['ai', 'chat', 'agent', 'llm', 'prompt', 'generate', 'bot', 'assistant'])) return 'ai';
  if (has(words, ['search', 'find', 'filter', 'feed', 'recommend', 'ranking'])) return 'search';
  return 'default';
};

const SCHEMAS = {
  shop: [
    { name: 'customers', fields: [['id', 'uuid', 'PK'], ['email', 'varchar', ''], ['name', 'varchar', ''], ['created_at', 'timestamp', '']] },
    { name: 'products', fields: [['id', 'uuid', 'PK'], ['name', 'varchar', ''], ['price_cents', 'int', ''], ['stock', 'int', '']] },
    { name: 'orders', fields: [['id', 'uuid', 'PK'], ['customer_id', 'uuid', 'FK'], ['status', 'varchar', ''], ['total_cents', 'int', ''], ['placed_at', 'timestamp', '']] },
    { name: 'order_items', fields: [['id', 'uuid', 'PK'], ['order_id', 'uuid', 'FK'], ['product_id', 'uuid', 'FK'], ['qty', 'int', '']] },
  ],
  content: [
    { name: 'users', fields: [['id', 'uuid', 'PK'], ['email', 'varchar', ''], ['display_name', 'varchar', ''], ['created_at', 'timestamp', '']] },
    { name: 'posts', fields: [['id', 'uuid', 'PK'], ['author_id', 'uuid', 'FK'], ['title', 'varchar', ''], ['body', 'text', ''], ['published_at', 'timestamp', '']] },
    { name: 'comments', fields: [['id', 'uuid', 'PK'], ['post_id', 'uuid', 'FK'], ['author_id', 'uuid', 'FK'], ['body', 'text', '']] },
  ],
  chat: [
    { name: 'users', fields: [['id', 'uuid', 'PK'], ['email', 'varchar', ''], ['last_seen', 'timestamp', '']] },
    { name: 'conversations', fields: [['id', 'uuid', 'PK'], ['title', 'varchar', ''], ['created_at', 'timestamp', '']] },
    { name: 'messages', fields: [['id', 'uuid', 'PK'], ['conversation_id', 'uuid', 'FK'], ['sender_id', 'uuid', 'FK'], ['body', 'text', ''], ['sent_at', 'timestamp', '']] },
  ],
  tasks: [
    { name: 'users', fields: [['id', 'uuid', 'PK'], ['email', 'varchar', ''], ['name', 'varchar', '']] },
    { name: 'projects', fields: [['id', 'uuid', 'PK'], ['owner_id', 'uuid', 'FK'], ['name', 'varchar', ''], ['created_at', 'timestamp', '']] },
    { name: 'tasks', fields: [['id', 'uuid', 'PK'], ['project_id', 'uuid', 'FK'], ['title', 'varchar', ''], ['status', 'varchar', ''], ['due_date', 'date', '']] },
  ],
  booking: [
    { name: 'users', fields: [['id', 'uuid', 'PK'], ['email', 'varchar', ''], ['name', 'varchar', '']] },
    { name: 'events', fields: [['id', 'uuid', 'PK'], ['title', 'varchar', ''], ['starts_at', 'timestamp', ''], ['seats', 'int', '']] },
    { name: 'bookings', fields: [['id', 'uuid', 'PK'], ['event_id', 'uuid', 'FK'], ['user_id', 'uuid', 'FK'], ['status', 'varchar', '']] },
  ],
};

const schemaKey = (words) => {
  if (has(words, ['shop', 'store', 'ecommerce', 'order', 'cart', 'payment', 'checkout', 'product', 'menu'])) return 'shop';
  if (has(words, ['blog', 'post', 'article', 'content', 'news', 'wiki', 'forum'])) return 'content';
  if (has(words, ['chat', 'message', 'inbox', 'conversation', 'support', 'dm'])) return 'chat';
  if (has(words, ['booking', 'reservation', 'event', 'ticket', 'calendar', 'class'])) return 'booking';
  return 'tasks';
};

const svgImage = (title, seed) => {
  const palettes = [
    ['#0ea5e9', '#6366f1', '#0f172a'],
    ['#f97316', '#ec4899', '#1e1b4b'],
    ['#22c55e', '#0d9488', '#0b1f1a'],
    ['#a855f7', '#3b82f6', '#111827'],
  ];
  const [a, b, c] = palettes[seed % palettes.length];
  const safe = String(title).slice(0, 34).replace(/[<>&]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400" viewBox="0 0 640 400">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>
<rect width="640" height="400" fill="${c}"/>
<circle cx="120" cy="90" r="150" fill="url(#g)" opacity="0.85"/>
<circle cx="520" cy="300" r="180" fill="url(#g)" opacity="0.55"/>
<rect x="60" y="250" width="520" height="90" rx="16" fill="#ffffff" opacity="0.08"/>
<text x="88" y="304" font-family="system-ui, sans-serif" font-size="30" font-weight="700" fill="#ffffff">${safe}</text>
</svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
};

export function localGenerate(type, prompt) {
  const words = keywords(prompt);
  const title = titleOf(prompt, demoPayload[type]?.title || 'Generated content');
  const subject = words.slice(0, 3).join(' ') || 'the product';

  if (type === 'flowchart') {
    const steps = FLOWS[flowKey(words)];
    const key = flowKey(words);
    const ids = 'ABCDE';
    let mermaid = 'flowchart TD\n';
    steps.forEach((s, i) => {
      mermaid += `  ${ids[i]}[${s}]\n`;
    });
    if (key === 'auth') {
      mermaid += `  ${ids[2]}{Verify credentials}\n  ${ids[2]} -->|Valid| ${ids[3]}\n  ${ids[2]} -->|Invalid| ${ids[1]}\n  ${ids[3]} --> ${ids[4]}\n  ${ids[1]} --> ${ids[2]}\n`;
      steps[2] = 'Verify credentials';
    } else {
      for (let i = 0; i < steps.length - 1; i++) mermaid += `  ${ids[i]} --> ${ids[i + 1]}\n`;
    }
    return { title, mermaid, steps };
  }

  if (type === 'database_erd') {
    return { title, tables: clone(SCHEMAS[schemaKey(words)]) };
  }

  if (type === 'text_note') {
    const w = words.slice(0, 4);
    const text = `### ${title}\n\n**Goal:** a clear, reliable design for ${subject}.\n\n- **Entry point:** the user action that starts the ${w[0] || 'main'} flow\n- **Core service:** handles ${w[1] || 'business'} rules and validation\n- **Data layer:** stores state for ${w[2] || 'records'} with simple indexes\n- **Failure plan:** retries, clear errors and a small alert set\n- **Open questions:** scale target, owner, first milestone`;
    return { title, text };
  }

  if (type === 'ui_wireframe') {
    const nav = title.split(' ')[0] || 'Workspace';
    const html = `<div style="font-family:system-ui,sans-serif;color:#0f172a">
<header style="display:flex;justify-content:space-between;align-items:center;padding:12px 18px;background:#fff;border-bottom:1px solid #e2e8f0"><b>${nav}</b><span style="color:#64748b;font-size:12px">Search &middot; Inbox &middot; Profile</span></header>
<main style="padding:18px"><h2 style="margin:0 0 4px;font-size:18px">${title}</h2><p style="margin:0 0 14px;color:#64748b;font-size:12px">Overview for ${subject}</p>
<section style="display:flex;gap:12px"><article style="flex:1;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:14px"><small style="color:#64748b">Active</small><div style="font-size:22px;font-weight:700">24</div></article><article style="flex:1;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:14px"><small style="color:#64748b">Done this week</small><div style="font-size:22px;font-weight:700">118</div></article><article style="flex:1;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:14px"><small style="color:#64748b">Alerts</small><div style="font-size:22px;font-weight:700">2</div></article></section>
<section style="margin-top:12px;background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:14px"><b style="font-size:13px">Recent activity</b><div style="height:8px;background:#f1f5f9;border-radius:4px;margin-top:10px"></div><div style="height:8px;background:#f1f5f9;border-radius:4px;margin-top:8px;width:80%"></div><div style="height:8px;background:#f1f5f9;border-radius:4px;margin-top:8px;width:60%"></div></section>
<div style="margin-top:14px"><button style="background:#0f172a;color:#fff;border:none;border-radius:8px;padding:10px 18px;font-size:13px">New ${subject}</button></div></main></div>`;
    return { title, html };
  }

  if (type === 'landing_page') {
    const html = `<section style="padding:44px 24px;text-align:center;font-family:system-ui,sans-serif;background:#0b1020;color:#fff;border-radius:12px">
<div style="font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#7dd3fc;margin-bottom:10px">${words[0] || 'New'} &middot; ${words[1] || 'product'}</div>
<h1 style="font-size:30px;margin:0 0 10px">${title}</h1>
<p style="color:#94a3b8;margin:0 auto 22px;max-width:420px">A faster way to handle ${subject}. Simple setup, clear results, no clutter.</p>
<button style="background:#7dd3fc;color:#0b1020;border:none;padding:12px 26px;border-radius:8px;font-weight:700;font-size:14px">Get early access</button>
<div style="display:flex;gap:10px;justify-content:center;margin-top:26px;flex-wrap:wrap"><span style="border:1px solid #334155;border-radius:99px;padding:6px 12px;font-size:12px;color:#cbd5e1">Fast setup</span><span style="border:1px solid #334155;border-radius:99px;padding:6px 12px;font-size:12px;color:#cbd5e1">Works anywhere</span><span style="border:1px solid #334155;border-radius:99px;padding:6px 12px;font-size:12px;color:#cbd5e1">Built for teams</span></div></section>`;
    return { title, html };
  }

  if (type === 'presentation') {
    return {
      title,
      slides: [
        { title: 'The problem', bullets: [`${titleCase(subject)} is slow and manual today`, 'Teams lose time on hand-offs', 'Existing tools are too heavy'] },
        { title: 'The idea', bullets: [`One place to run ${subject}`, 'Clear output at every step', 'Set up in minutes'] },
        { title: 'How it works', bullets: ['Connect your data', 'Run the workflow', 'Review and share'] },
        { title: 'Why now', bullets: ['Demand is growing', 'Cost of AI keeps falling', 'Small teams want focus'] },
        { title: 'Roadmap', bullets: ['Week 1: core flow', 'Week 2: sharing', 'Week 3: pilot users'] },
        { title: 'The ask', bullets: ['Pilot with 5 teams', 'Feedback on pricing', 'Intro to design partners'] },
      ],
    };
  }

  if (type === 'ad_creative') {
    return {
      title,
      headline: `${title}: less work, better ${words[0] || 'results'}`,
      body: `Meet the simplest way to handle ${subject}. Start in minutes and see the difference in the first week.`,
      cta: 'Try it free',
      targeting: `Teams and solo builders looking for ${subject}`,
    };
  }

  if (type === 'video_ad') {
    return { title, text: `6-second product spot for ${subject}`, videoUrl: '' };
  }

  if (type === 'tech_stack') {
    const categories = [
      { name: 'Frontend', items: has(words, ['mobile', 'ios', 'android', 'phone']) ? ['React Native', 'Expo', 'TypeScript'] : ['React', 'Tailwind CSS', 'Vite'] },
      { name: 'Backend', items: has(words, ['python', 'ml', 'data']) ? ['Python', 'FastAPI', 'Pydantic'] : ['Node.js', 'Express', 'REST API'] },
      { name: 'Database', items: has(words, ['search', 'feed', 'ai', 'chat']) ? ['PostgreSQL', 'pgvector', 'Redis'] : ['PostgreSQL', 'Redis'] },
      { name: 'DevOps', items: ['Docker', 'GitHub Actions', 'Vercel'] },
    ];
    if (has(words, ['payment', 'checkout', 'shop', 'store', 'ecommerce', 'subscription'])) {
      categories.push({ name: 'Payments', items: ['Stripe', 'Stripe Billing'] });
    }
    if (has(words, ['ai', 'chat', 'llm', 'agent', 'bot', 'assistant'])) {
      categories.push({ name: 'AI', items: ['OpenAI API', 'Anthropic API', 'LangChain'] });
    }
    if (has(words, ['realtime', 'multiplayer', 'live', 'collab', 'sync'])) {
      categories.push({ name: 'Realtime', items: ['WebSockets', 'Socket.IO', 'Yjs'] });
    }
    return { title, categories };
  }

  if (type === 'pseudocode') {
    const key = flowKey(words);
    const codeByKey = {
      auth: `function login(email, password):\n  user = database.findByEmail(email)\n\n  if user is None:\n    return "Invalid email or password"\n\n  if not verifyPassword(password, user.passwordHash):\n    return "Invalid email or password"\n\n  token = createSession(user.id)\n  return { token, user }`,
      checkout: `function checkout(cart, payment):\n  if cart.items is empty:\n    return "Cart is empty"\n\n  total = sum(item.price * item.qty for item in cart.items)\n  charge = chargePayment(payment, total)\n\n  if charge.failed:\n    return "Payment declined"\n\n  order = createOrder(cart, charge.id)\n  sendReceipt(order)\n  return order`,
      upload: `function upload(file):\n  if file.size > MAX_SIZE:\n    return "File is too large"\n\n  key = storage.put(file)\n  record = database.insert("files", { key, name: file.name })\n  queueIndex(record.id)\n  return record`,
      ai: `function answer(prompt):\n  context = buildContext(prompt)\n  reply = model.generate(prompt, context)\n  reply = validate(reply)\n  return reply`,
      search: `function search(query):\n  terms = tokenize(query)\n  hits = index.search(terms, limit = 20)\n  ranked = rank(hits, query)\n  return ranked`,
      default: `function process(request):\n  input = validate(request)\n\n  if input.invalid:\n    return "Bad request"\n\n  result = run(input)\n  save(result)\n  return result`,
    };
    return { title, code: codeByKey[key], language: 'pseudocode' };
  }

  if (type === 'image') {
    const seed = words.reduce((n, w) => n + w.length, 0);
    return { title, imageUrl: svgImage(title, seed), text: `Concept art for ${subject}` };
  }

  return { ...clone(demoPayload[type] || demoPayload.text_note), title };
}

const titleCase = (s) => s.replace(/\b\w/g, (c) => c.toUpperCase());

// ---------------------------------------------------------------- suggestions

const SUGGEST_RULES = [
  ['flowchart', ['flow', 'process', 'pipeline', 'journey', 'onboard', 'diagram', 'architecture', 'steps', 'workflow']],
  ['database_erd', ['database', 'schema', 'erd', 'tables', 'data', 'model', 'sql', 'storage', 'store']],
  ['tech_stack', ['stack', 'tools', 'technology', 'tech', 'framework', 'language', 'build']],
  ['ui_wireframe', ['ui', 'wireframe', 'screen', 'page', 'dashboard', 'layout', 'mockup', 'interface']],
  ['landing_page', ['landing', 'homepage', 'website', 'site', 'marketing', 'launch']],
  ['presentation', ['pitch', 'deck', 'slides', 'presentation', 'investor']],
  ['ad_creative', ['ad', 'ads', 'campaign', 'copy', 'promo', 'marketing']],
  ['pseudocode', ['algorithm', 'pseudocode', 'code', 'logic', 'function', 'sort']],
  ['image', ['logo', 'image', 'art', 'illustration', 'visual', 'brand', 'icon']],
  ['video_ad', ['video', 'reel', 'clip', 'commercial', 'trailer']],
  ['text_note', ['note', 'notes', 'doc', 'summary', 'plan', 'write']],
];

function suggestFor(message) {
  const text = ' ' + String(message || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ') + ' ';
  const picked = [];
  for (const [type, keys] of SUGGEST_RULES) {
    if (keys.some((k) => text.includes(' ' + k + ' '))) picked.push(type);
  }
  if (picked.length < 2) {
    for (const type of ['flowchart', 'text_note', 'tech_stack']) {
      if (!picked.includes(type)) picked.push(type);
      if (picked.length >= 3) break;
    }
  }
  return picked.slice(0, 5);
}

// ---------------------------------------------------------------- client

const noop = async () => ({ ok: true });

export const localClient = {
  auth: {
    me: async () => currentUser(),
    updateMe,
    isAuthenticated: async () => true,
    logout: async () => {
      window.location.hash = '#/';
      return true;
    },
    redirectToLogin: () => {},
    loginWithProvider: noop,
    register: noop,
    loginViaEmailPassword: async () => currentUser(),
    verifyOtp: noop,
    resendOtp: noop,
    resetPasswordRequest: noop,
    resetPassword: noop,
    setToken: noop,
  },
  app: {
    getPublicSettings: async () => ({ id: 'local-vaporspace', public_settings: {} }),
  },
  entities: {
    Canvases: makeEntity('Canvases'),
    CanvasElements: makeEntity('CanvasElements'),
    SharedWorkspaces: makeEntity('SharedWorkspaces', seedWorkspaces),
  },
  integrations: {
    Core: {
      InvokeLLM: async ({ prompt = '' } = {}) => {
        if (prompt.includes('Suggest which content types')) {
          const m = prompt.match(/The user said: "([\s\S]*?)"\. You are an AI assistant/);
          const message = m ? m[1] : '';
          const suggestions = suggestFor(message);
          return {
            message: `Love it — I can help with “${message.slice(0, 80)}”. I picked a few cards that fit. Untick what you do not need, then press Generate.`,
            suggestions,
          };
        }
        return {};
      },
      GenerateImage: async ({ prompt = '' } = {}) => {
        const title = titleOf(prompt, 'Concept');
        return { url: svgImage(title, title.length) };
      },
      GenerateVideo: async () => ({ url: '' }),
      UploadPublicFile: async ({ file }) =>
        new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve({ file_url: reader.result });
          reader.onerror = () => reject(new Error('Could not read file'));
          reader.readAsDataURL(file);
        }),
    },
  },
};

export { starterElements, demoPayload };
