// The order chat's script: who to send to, which questions, and the message.
// No DOM here, so tests can import it in Node.

export const CONFIG = {
  brand: 'Cherry & Crema',
  studio: 'Compass Digital',
  whatsapp: '94763651998',
  phoneDisplay: '+94 76 365 1998',
  phone: '+94763651998',
  email: 'info@compassdigital.space',
  address: 'Colombo, Sri Lanka',
};

export const MILK_DRINKS = ['Flat white', 'Iced latte', 'Cinnamon cappuccino'];

// Each step: the barista's question, the quick replies, and when to skip it.
// An option with `input` opens a small field instead of answering at once.
export const STEPS = [
  {
    key: 'drink',
    label: 'Drink',
    ask: () => "Hi, I'm at the bar. What can I make for you?",
    options: () => [
      { label: 'Espresso' }, { label: 'Flat white' }, { label: 'Iced latte' }, { label: 'Pour-over' },
      { label: 'Something else', input: { type: 'text', placeholder: 'Type a drink or a cake', max: 60 } },
    ],
  },
  {
    key: 'qty',
    label: 'How many',
    ask: (s) => `${s.drink}, lovely. How many?`,
    options: () => [
      { label: '1' }, { label: '2' }, { label: '3' }, { label: '4' }, { label: '5' },
      { label: 'More', input: { type: 'number', placeholder: 'How many?', min: 6, max: 30 } },
    ],
  },
  {
    key: 'milk',
    label: 'Milk',
    skip: (s) => !MILK_DRINKS.includes(s.drink),
    ask: (s) => (Number(s.qty) > 1 ? 'Dairy or oat milk for those?' : 'Dairy or oat milk?'),
    options: () => [{ label: 'Dairy milk' }, { label: 'Oat milk' }, { label: 'No milk' }],
  },
  {
    key: 'where',
    label: 'Pickup or table',
    ask: () => 'Will you pick it up at the counter, or shall I hold a table?',
    options: () => [{ label: 'Pickup' }, { label: 'Table for 2' }, { label: 'Table for 4' }, { label: 'Table for 6 or more' }],
  },
  {
    key: 'when',
    label: 'When',
    ask: (s) => (s.where === 'Pickup' ? 'When should it be ready?' : 'When will you arrive?'),
    options: () => [
      { label: 'As soon as I arrive' }, { label: 'In 30 minutes' },
      { label: 'Later today', input: { type: 'time', prefix: 'Today at ' } },
      { label: 'Another day', input: { type: 'datetime-local' } },
    ],
  },
  {
    key: 'name',
    label: 'Name',
    ask: () => 'Last one. What name should I write on the cup?',
    options: () => [],
    input: { type: 'text', placeholder: 'Your name', max: 40, required: true },
  },
];

export function nextStep(state, from = 0) {
  for (let i = from; i < STEPS.length; i++) {
    const st = STEPS[i];
    if (st.skip && st.skip(state)) continue;
    if (state[st.key] === undefined) return i;
  }
  return -1;
}

// "2026-12-20T09:30" becomes "Sun 20 Dec, 9:30 AM".
export function formatDateTime(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value || '');
  if (!m) return value;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()];
  const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+m[2] - 1];
  return `${day} ${+m[3]} ${mon}, ${formatTime(`${m[4]}:${m[5]}`)}`;
}

export function formatTime(value) {
  const m = /^(\d{2}):(\d{2})$/.exec(value || '');
  if (!m) return value;
  const h = +m[1];
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}

export function summaryRows(state) {
  const drink = state.milk && state.milk !== 'No milk' ? `${state.drink}, ${state.milk.toLowerCase()}` : state.drink;
  return [
    ['Order', `${state.qty} × ${drink}`],
    ['Pickup or table', state.where],
    ['When', state.when],
    ['Name', state.name],
  ];
}

export function buildMessage(state) {
  const lines = summaryRows(state).map(([k, v]) => `${k}: ${v}`);
  return [
    `Hello ${CONFIG.studio}, this is an order from the ${CONFIG.brand} concept page.`,
    '',
    ...lines,
    '',
    `I understand ${CONFIG.brand} is a concept and nothing is paid here.`,
  ].join('\n');
}

export function whatsappLink(state) {
  return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(buildMessage(state))}`;
}

export function emailLink(state) {
  const subject = `${CONFIG.brand} order for ${state.name}`;
  return `mailto:${CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(buildMessage(state))}`;
}
