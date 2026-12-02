const make = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text) el.textContent = text;
  return el;
};

const toggle = make('button', 'bh-chat-toggle', 'Ask BHARAT');
toggle.type = 'button';
toggle.setAttribute('aria-expanded', 'false');
toggle.setAttribute('aria-controls', 'bh-chat-panel');
const panel = make('section', 'bh-chat-panel');
panel.id = 'bh-chat-panel';
panel.hidden = true;
panel.setAttribute('role', 'dialog');
panel.setAttribute('aria-labelledby', 'bh-chat-title');
const head = make('div', 'bh-chat-head');
const titleWrap = make('div');
const title = make('div', 'bh-chat-title', 'Ask BHARAT');
title.id = 'bh-chat-title';
titleWrap.append(title, make('div', 'bh-chat-subtitle', 'INDIAN HERITAGE GUIDE'));
const close = make('button', 'bh-chat-close', '×');
close.type = 'button';
close.setAttribute('aria-label', 'Close chat');
head.append(titleWrap, close);
const messages = make('div', 'bh-chat-messages');
messages.setAttribute('role', 'log');
messages.setAttribute('aria-live', 'polite');
messages.setAttribute('aria-relevant', 'additions');
const suggestions = make('div', 'bh-chat-suggestions');
const form = make('form', 'bh-chat-form');
const input = make('textarea', 'bh-chat-input');
input.rows = 1;
input.maxLength = 1000;
input.placeholder = 'Ask about India’s heritage…';
input.setAttribute('aria-label', 'Your message');
const send = make('button', 'bh-chat-send', 'Send');
send.type = 'submit';
form.append(input, send);
const status = make('div', 'bh-chat-status');
status.setAttribute('role', 'status');
panel.append(head, messages, suggestions, form, status);
document.body.append(toggle, panel);

const history = [];
const addMessage = (role, text) => {
  const bubble = make('div', 'bh-chat-message', text);
  bubble.dataset.role = role;
  messages.append(bubble);
  messages.scrollTop = messages.scrollHeight;
  return bubble;
};
const starterQuestions = ['Tell me about the Taj Mahal', 'What is Diwali?', 'Indian temple architecture', 'Explore Indian traditions'];
addMessage('assistant', 'Namaste! I’m an AI guide to India’s heritage, monuments, festivals, and culture. I can make mistakes, so please verify important details. What would you like to explore?');
starterQuestions.forEach(question => {
  const button = make('button', 'bh-chat-suggestion', question);
  button.type = 'button';
  button.addEventListener('click', () => { input.value = question; form.requestSubmit(); });
  suggestions.append(button);
});

const openChat = () => {
  panel.hidden = false;
  toggle.setAttribute('aria-expanded', 'true');
  input.focus();
};
const closeChat = () => {
  panel.hidden = true;
  toggle.setAttribute('aria-expanded', 'false');
  toggle.focus();
};
toggle.addEventListener('click', () => panel.hidden ? openChat() : closeChat());
close.addEventListener('click', closeChat);
document.addEventListener('keydown', event => {
  if (!panel.hidden && event.key === 'Escape') closeChat();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text || send.disabled) return;
  suggestions.replaceChildren();
  addMessage('user', text);
  history.push({ role: 'user', text });
  input.value = '';
  send.disabled = true;
  status.textContent = 'Thinking…';
  const pending = addMessage('assistant', '…');
  let serverMessage = '';
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: history.slice(-10).map(({ role, text }) => ({ role, text: text.slice(0, 1000) }))
      })
    });
    const data = await response.json();
    if (!response.ok) { serverMessage = typeof data.error === 'string' ? data.error : ''; throw new Error('Chat request failed.'); }
    if (typeof data.reply !== 'string' || !data.reply.trim()) throw new Error('No response was returned.');
    pending.textContent = data.reply.trim();
    history.push({ role: 'assistant', text: data.reply.trim() });
    status.textContent = '';
  } catch {
    history.pop();
    pending.textContent = serverMessage || 'Sorry, I could not get a reply. Please check your connection and try again.';
    const retry = make('button', 'bh-chat-suggestion', 'Try again');
    retry.type = 'button';
    retry.addEventListener('click', () => { input.value = text; form.requestSubmit(); retry.remove(); });
    status.replaceChildren(retry);
  } finally {
    send.disabled = false;
    input.focus();
    messages.scrollTop = messages.scrollHeight;
  }
});

input.addEventListener('keydown', event => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

