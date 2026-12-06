// UI layer: routing, rendering and event wiring. All persistence lives in store.js.

const root = document.getElementById("app");

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function allCategories() {
  return [...new Set(Store.allCards().map(c => c.category))].sort();
}

// ---------- Global UI state ----------
let currentView = "home";
let reviewQueue = [];
let reviewIndex = 0;
let answerShown = false;
let quizState = null;
let studyScope = { category: "All", starredOnly: false };
let browseState = { search: "", category: "All" };
let toasts = [];
let addCardOpen = false;
let addCardError = "";
let authError = "";
let authBusy = false;
let authEmail = "";
let authPassword = "";
let authScreenSkipped = sessionStorage.getItem("recall_guest") === "1";

document.documentElement.setAttribute("data-theme", Store.getSettings().theme || "dark");

function showToast(message, type = "info") {
  const id = `${Date.now()}_${Math.random()}`;
  toasts.push({ id, message, type });
  render();
  setTimeout(() => {
    toasts = toasts.filter(t => t.id !== id);
    render();
  }, 3200);
}

function scopedCards() {
  let cards = Store.allCards();
  if (studyScope.category !== "All") cards = cards.filter(c => c.category === studyScope.category);
  if (studyScope.starredOnly) cards = cards.filter(c => Store.isStarred(c.id));
  return cards;
}

function navigate(view) {
  currentView = view;
  render();
}

// ---------- Review actions ----------
function startReview() {
  let pool = scopedCards().filter(c => Store.ensureCardEntry(c.id).dueDate <= Date.now());
  if (pool.length === 0) pool = scopedCards();
  if (pool.length === 0) {
    showToast("No cards in that scope yet.", "error");
    return;
  }
  reviewQueue = shuffle(pool);
  reviewIndex = 0;
  answerShown = false;
  navigate("review");
}

function showAnswerHandler() {
  answerShown = true;
  render();
}

function markCard(outcome) {
  const card = reviewQueue[reviewIndex];
  if (!card) return;
  const prevStreak = Store.streak.count;
  Store.recordReview(card.id, outcome);
  if (Store.streak.count > prevStreak && Store.streak.count > 1 && Store.streak.count % 5 === 0) {
    showToast(`${Store.streak.count}-day streak! Keep it going.`, "success");
  }
  reviewIndex += 1;
  answerShown = false;
  render();
}

function toggleStarCurrentCard(cardId) {
  Store.toggleStar(cardId);
  render();
}

// ---------- Quiz actions ----------
function startQuiz() {
  let pool = scopedCards();
  if (pool.length === 0) {
    pool = Store.allCards();
    showToast("Scope was empty — quizzing the full deck instead.", "info");
  }
  const count = Math.min(10, pool.length);
  const questions = shuffle(pool).slice(0, count).map(card => {
    const fullDeck = Store.allCards();
    const sameCategory = fullDeck.filter(c => c.id !== card.id && c.category === card.category);
    const otherCategory = fullDeck.filter(c => c.id !== card.id && c.category !== card.category);
    const distractorPool = [...shuffle(sameCategory), ...shuffle(otherCategory)];
    const distractors = distractorPool.slice(0, 3).map(c => c.back);
    const options = shuffle([card.back, ...distractors]);
    return { card, options, selected: null };
  });
  quizState = { questions, index: 0, score: 0 };
}

function selectQuizOption(opt) {
  const q = quizState.questions[quizState.index];
  if (q.selected !== null) return;
  q.selected = opt;
  if (opt === q.card.back) quizState.score += 1;
  render();
}

function nextQuestion() {
  quizState.index += 1;
  if (quizState.index >= quizState.questions.length) {
    Store.recordQuizResult(quizState.score, quizState.questions.length);
  }
  render();
}

// ---------- Add card ----------
function submitAddCard(form) {
  const category = form.category.value.trim();
  const front = form.front.value.trim();
  const back = form.back.value.trim();
  const explanation = form.explanation.value.trim();
  if (!category || !front || !back) {
    addCardError = "Category, question and answer are all required.";
    render();
    return;
  }
  Store.addCustomCard({ category, front, back, explanation });
  addCardOpen = false;
  addCardError = "";
  showToast("Card added to your deck.", "success");
  render();
}

// ---------- Auth (dummy signup/login demo) ----------
const DEMO_ACCOUNTS = [
  { label: "Demo account 1", email: "demo.recall.verify@gmail.com", password: "password123" },
  { label: "Demo account 2", email: "demo2.recall.verify@gmail.com", password: "password123" },
];

async function quickDemoLogin(account) {
  authError = "";
  authBusy = true;
  render();

  const result = await Auth.signIn(account.email, account.password);
  authBusy = false;

  if (!result.ok) {
    authError = result.error;
    render();
    return;
  }

  authEmail = "";
  authPassword = "";
  showToast(`Logged in as ${account.label}.`, "success");
  render();
}

async function submitAuth(which, form) {
  const email = form.email.value.trim();
  const password = form.password.value;
  authError = "";
  authBusy = true;
  render();

  const result = which === "signup" ? await Auth.signUp(email, password) : await Auth.signIn(email, password);
  authBusy = false;

  if (!result.ok) {
    authError = result.error;
    render();
    return;
  }

  authEmail = "";
  authPassword = "";
  if (result.needsConfirmation) {
    showToast("Check your email to confirm your account.", "info");
  } else {
    showToast(which === "signup" ? "Account created." : "Logged in.", "success");
  }
  render();
}

async function submitSignOut() {
  await Auth.signOut();
  authScreenSkipped = false;
  sessionStorage.removeItem("recall_guest");
  showToast("Signed out.", "info");
  render();
}

// ---------- Keyboard shortcuts ----------
document.addEventListener("keydown", e => {
  const tag = (e.target.tagName || "").toLowerCase();
  if (tag === "input" || tag === "textarea" || tag === "select") return;

  if (currentView === "review") {
    if (reviewIndex >= reviewQueue.length) return;
    if (!answerShown && e.code === "Space") {
      e.preventDefault();
      showAnswerHandler();
    } else if (answerShown) {
      if (e.key === "1") markCard("again");
      else if (e.key === "2") markCard("good");
      else if (e.key === "3") markCard("easy");
    }
  } else if (currentView === "quiz") {
    if (!quizState || quizState.index >= quizState.questions.length) return;
    const q = quizState.questions[quizState.index];
    if (q.selected === null) {
      const idx = ["1", "2", "3", "4"].indexOf(e.key);
      if (idx >= 0 && q.options[idx] !== undefined) selectQuizOption(q.options[idx]);
    } else if (e.key === "Enter") {
      nextQuestion();
    }
  }
});

// ---------- Shared small components ----------
const ICONS = {
  due: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>`,
  mastered: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M8 12.5l2.8 2.8L16.5 9"/><circle cx="12" cy="12" r="9"/></svg>`,
  streak: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3c1 3-3 4-3 7a3 3 0 006 0c0-1-.5-1.6-.5-1.6s2 1 2 4.1A4.5 4.5 0 0112 17a4.5 4.5 0 01-4.5-4.5C7.5 8 12 7 12 3z"/></svg>`,
  star: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3.5l2.6 5.3 5.9.8-4.3 4.1 1 5.8L12 16.6l-5.2 2.9 1-5.8-4.3-4.1 5.9-.8z"/></svg>`,
  starFilled: `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5l2.6 5.3 5.9.8-4.3 4.1 1 5.8L12 16.6l-5.2 2.9 1-5.8-4.3-4.1 5.9-.8z"/></svg>`,
};

function el(tag, className, html) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html !== undefined) node.innerHTML = html;
  return node;
}

function statCard(label, value, icon) {
  const div = el("div", "stat-card");
  div.appendChild(el("div", "stat-icon", ICONS[icon] || ""));
  div.appendChild(el("div", "stat-value", String(value)));
  div.appendChild(el("div", "stat-label", label));
  return div;
}

function progressBar(current, total, labelText) {
  const wrap = el("div", "progress-wrap");
  wrap.appendChild(el("div", "progress-label", labelText));
  const track = el("div", "progress-track");
  const fill = el("div", "progress-fill");
  fill.style.width = `${total ? Math.min(100, Math.round((current / total) * 100)) : 0}%`;
  track.appendChild(fill);
  wrap.appendChild(track);
  return wrap;
}

function starButton(cardId) {
  const starred = Store.isStarred(cardId);
  const btn = document.createElement("button");
  btn.className = "star-btn" + (starred ? " active" : "");
  btn.innerHTML = starred ? ICONS.starFilled : ICONS.star;
  btn.title = starred ? "Unstar" : "Star for focused review";
  btn.addEventListener("click", e => {
    e.stopPropagation();
    toggleStarCurrentCard(cardId);
  });
  return btn;
}

// ---------- Layout ----------
function render() {
  root.innerHTML = "";

  if (Auth.isLoading()) return;

  if (!Auth.getUser() && !authScreenSkipped) {
    root.appendChild(renderAuthGate());
    root.appendChild(renderToasts());
    return;
  }

  root.appendChild(renderNav());
  const section = el("div", "view");
  if (currentView === "home") section.appendChild(renderHome());
  else if (currentView === "review") section.appendChild(renderReview());
  else if (currentView === "quiz") section.appendChild(renderQuiz());
  else if (currentView === "browse") section.appendChild(renderBrowse());
  else if (currentView === "stats") section.appendChild(renderStats());
  else if (currentView === "settings") section.appendChild(renderSettings());
  root.appendChild(section);
  root.appendChild(renderToasts());
  if (addCardOpen) root.appendChild(renderAddCardModal());
}

function renderNav() {
  const nav = el("nav", "nav");
  const brand = el("div", "brand", `<span class="brand-mark">R</span><span class="brand-text">Recall<span class="brand-sub">GK &amp; Vocabulary</span></span>`);
  nav.appendChild(brand);

  const links = el("div", "nav-links");
  [["home", "Home"], ["review", "Review"], ["quiz", "Quiz"], ["browse", "Browse"], ["stats", "Stats"], ["settings", "Settings"]].forEach(([key, label]) => {
    const btn = document.createElement("button");
    btn.textContent = label;
    btn.className = "nav-btn" + (currentView === key ? " active" : "");
    btn.addEventListener("click", () => navigate(key));
    links.appendChild(btn);
  });
  nav.appendChild(links);
  return nav;
}

function renderToasts() {
  const wrap = el("div", "toast-stack");
  wrap.setAttribute("aria-live", "polite");
  toasts.forEach(t => {
    wrap.appendChild(el("div", `toast toast-${t.type}`, t.message));
  });
  return wrap;
}

// ---------- Auth gate ----------
function buildAuthFields() {
  const fragment = document.createDocumentFragment();

  const form = document.createElement("form");
  form.className = "modal-form";

  const emailField = document.createElement("input");
  emailField.type = "email";
  emailField.name = "email";
  emailField.placeholder = "Email";
  emailField.setAttribute("aria-label", "Email");
  emailField.required = true;
  emailField.value = authEmail;
  emailField.addEventListener("input", () => {
    authEmail = emailField.value;
  });

  const passField = document.createElement("input");
  passField.type = "password";
  passField.name = "password";
  passField.placeholder = "Password (min 6 characters)";
  passField.setAttribute("aria-label", "Password");
  passField.minLength = 6;
  passField.required = true;
  passField.value = authPassword;
  passField.addEventListener("input", () => {
    authPassword = passField.value;
  });

  form.appendChild(emailField);
  form.appendChild(passField);

  if (authError) form.appendChild(el("div", "modal-error", authError));

  const actions = el("div", "modal-actions");
  const signUpBtn = document.createElement("button");
  signUpBtn.type = "submit";
  signUpBtn.name = "signup";
  signUpBtn.className = "btn secondary";
  signUpBtn.disabled = authBusy;
  signUpBtn.textContent = "Sign up";
  const signInBtn = document.createElement("button");
  signInBtn.type = "submit";
  signInBtn.name = "signin";
  signInBtn.className = "btn primary";
  signInBtn.disabled = authBusy;
  signInBtn.textContent = "Log in";
  actions.appendChild(signUpBtn);
  actions.appendChild(signInBtn);
  form.appendChild(actions);

  form.addEventListener("submit", e => {
    e.preventDefault();
    const which = e.submitter && e.submitter.name === "signup" ? "signup" : "signin";
    submitAuth(which, form);
  });

  fragment.appendChild(form);

  fragment.appendChild(el("p", "hint", "Or jump straight in with a demo account — no typing required:"));
  const demoRow = el("div", "data-row");
  DEMO_ACCOUNTS.forEach(account => {
    const demoBtn = document.createElement("button");
    demoBtn.type = "button";
    demoBtn.className = "btn secondary";
    demoBtn.disabled = authBusy;
    demoBtn.textContent = account.label;
    demoBtn.addEventListener("click", () => quickDemoLogin(account));
    demoRow.appendChild(demoBtn);
  });
  fragment.appendChild(demoRow);

  return fragment;
}

function renderAuthGate() {
  const wrap = el("div", "auth-gate");
  const card = el("div", "auth-card");

  card.appendChild(el("div", "brand", `<span class="brand-mark">R</span><span class="brand-text">Recall<span class="brand-sub">GK &amp; Vocabulary</span></span>`));
  card.appendChild(el("p", "hint", "Sign in to continue. Your flashcard progress stays on this device either way."));
  card.appendChild(buildAuthFields());

  const skipBtn = document.createElement("button");
  skipBtn.type = "button";
  skipBtn.className = "skip-link";
  skipBtn.textContent = "Continue without signing in";
  skipBtn.addEventListener("click", () => {
    authScreenSkipped = true;
    sessionStorage.setItem("recall_guest", "1");
    render();
  });
  card.appendChild(skipBtn);

  wrap.appendChild(card);
  return wrap;
}

// ---------- Home ----------
function renderHome() {
  const wrap = el("div", "home");

  const dueCount = scopedCards().filter(c => Store.ensureCardEntry(c.id).dueDate <= Date.now()).length;
  const totalCount = Store.allCards().length;

  const stats = el("div", "stats");
  stats.appendChild(statCard("Due today", Store.dueCards().length, "due"));
  stats.appendChild(statCard("Mastered", `${Store.masteredCount()} / ${totalCount}`, "mastered"));
  stats.appendChild(statCard("Day streak", Store.streak.count || 0, "streak"));
  wrap.appendChild(stats);

  wrap.appendChild(renderMiniHeatmap());

  const scopeBar = el("div", "scope-bar");
  const scopeLabel = el("div", "scope-label", "Study scope");
  scopeBar.appendChild(scopeLabel);

  const scopeControls = el("div", "scope-controls");
  const select = document.createElement("select");
  select.className = "scope-select";
  ["All", ...allCategories()].forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    if (cat === studyScope.category) opt.selected = true;
    select.appendChild(opt);
  });
  select.addEventListener("change", () => {
    studyScope.category = select.value;
    render();
  });
  scopeControls.appendChild(select);

  const starToggle = document.createElement("label");
  starToggle.className = "scope-check";
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = studyScope.starredOnly;
  checkbox.addEventListener("change", () => {
    studyScope.starredOnly = checkbox.checked;
    render();
  });
  starToggle.appendChild(checkbox);
  starToggle.appendChild(document.createTextNode(" Starred only"));
  scopeControls.appendChild(starToggle);
  scopeBar.appendChild(scopeControls);
  wrap.appendChild(scopeBar);

  const todayReviews = Store.getAccuracyTrend(1)[0].total;
  const dailyGoal = Store.getSettings().dailyGoal || 15;
  wrap.appendChild(progressBar(todayReviews, dailyGoal, `Daily goal — ${todayReviews} / ${dailyGoal} reviewed today`));

  const cta = el("div", "cta-row");
  const reviewBtn = document.createElement("button");
  reviewBtn.className = "btn primary";
  reviewBtn.textContent = dueCount > 0 ? `Start Review (${dueCount} due)` : "Review anyway";
  reviewBtn.addEventListener("click", startReview);
  cta.appendChild(reviewBtn);

  const quizBtn = document.createElement("button");
  quizBtn.className = "btn secondary";
  quizBtn.textContent = "Start Quiz";
  quizBtn.addEventListener("click", () => {
    startQuiz();
    navigate("quiz");
  });
  cta.appendChild(quizBtn);
  wrap.appendChild(cta);

  wrap.appendChild(el("p", "hint", "Review uses spaced repetition: cards you find hard come back sooner, cards you know well come back later. Press <kbd>Space</kbd> to flip and <kbd>1</kbd>/<kbd>2</kbd>/<kbd>3</kbd> to answer."));

  return wrap;
}

function renderMiniHeatmap() {
  const data = Store.getActivityHeatmap(70);
  const wrap = el("div", "heatmap-card");
  wrap.appendChild(el("div", "heatmap-title", "Last 10 weeks"));
  const grid = el("div", "heatmap");
  data.forEach(d => {
    const cell = document.createElement("div");
    const level = d.count === 0 ? 0 : d.count < 2 ? 1 : d.count < 4 ? 2 : 3;
    cell.className = `heat-cell heat-${level}`;
    cell.title = `${d.date}: ${d.count} action${d.count === 1 ? "" : "s"}`;
    grid.appendChild(cell);
  });
  wrap.appendChild(grid);
  return wrap;
}

// ---------- Review ----------
function renderReview() {
  const wrap = el("div", "review");

  if (reviewQueue.length === 0 || reviewIndex >= reviewQueue.length) {
    const done = el("div", "done-panel", `<h2>${reviewQueue.length === 0 ? "No active review" : "Review complete"}</h2><p>${reviewQueue.length === 0 ? "Head back home and start a review session." : `You reviewed ${reviewQueue.length} card${reviewQueue.length === 1 ? "" : "s"}.`}</p>`);
    const backBtn = document.createElement("button");
    backBtn.className = "btn primary";
    backBtn.textContent = "Back to Home";
    backBtn.addEventListener("click", () => navigate("home"));
    done.appendChild(backBtn);
    wrap.appendChild(done);
    return wrap;
  }

  const card = reviewQueue[reviewIndex];
  wrap.appendChild(progressBar(reviewIndex, reviewQueue.length, `Card ${reviewIndex + 1} of ${reviewQueue.length}`));

  const flashcard = el("div", "flashcard");
  const inner = el("div", "flashcard-inner" + (answerShown ? " flipped" : ""));

  const frontFace = el("div", "flashcard-face flashcard-front");
  const topRow = el("div", "card-top-row");
  topRow.appendChild(el("div", "card-category", card.category));
  topRow.appendChild(starButton(card.id));
  frontFace.appendChild(topRow);
  frontFace.appendChild(el("div", "card-front", card.front));

  const backFace = el("div", "flashcard-face flashcard-back");
  backFace.appendChild(el("div", "card-back", card.back));
  if (card.explanation) backFace.appendChild(el("div", "card-explanation", card.explanation));

  inner.appendChild(frontFace);
  inner.appendChild(backFace);
  flashcard.appendChild(inner);
  wrap.appendChild(flashcard);

  const controls = el("div", "controls");
  if (!answerShown) {
    const showBtn = document.createElement("button");
    showBtn.className = "btn primary";
    showBtn.textContent = "Show Answer";
    showBtn.addEventListener("click", showAnswerHandler);
    controls.appendChild(showBtn);
  } else {
    [["Again", "again", "danger"], ["Good", "good", "primary"], ["Easy", "easy", "success"]].forEach(([label, outcome, cls]) => {
      const btn = document.createElement("button");
      btn.className = `btn ${cls}`;
      btn.textContent = label;
      btn.addEventListener("click", () => markCard(outcome));
      controls.appendChild(btn);
    });
  }
  wrap.appendChild(controls);
  return wrap;
}

// ---------- Quiz ----------
function renderQuiz() {
  const wrap = el("div", "quiz");

  if (!quizState) startQuiz();

  if (quizState.questions.length === 0) {
    const done = el("div", "done-panel", `<h2>Not enough cards</h2><p>Add a few more cards before starting a quiz.</p>`);
    const backBtn = document.createElement("button");
    backBtn.className = "btn primary";
    backBtn.textContent = "Back to Home";
    backBtn.addEventListener("click", () => navigate("home"));
    done.appendChild(backBtn);
    wrap.appendChild(done);
    return wrap;
  }

  if (quizState.index >= quizState.questions.length) {
    const pct = Math.round((quizState.score / quizState.questions.length) * 100);
    const done = el("div", "done-panel", `<h2>Quiz complete</h2><p>Score: ${quizState.score} / ${quizState.questions.length} (${pct}%)</p>`);
    const retryBtn = document.createElement("button");
    retryBtn.className = "btn primary";
    retryBtn.textContent = "New Quiz";
    retryBtn.addEventListener("click", () => {
      startQuiz();
      render();
    });
    done.appendChild(retryBtn);
    const backBtn = document.createElement("button");
    backBtn.className = "btn secondary";
    backBtn.textContent = "Back to Home";
    backBtn.addEventListener("click", () => {
      quizState = null;
      navigate("home");
    });
    done.appendChild(backBtn);
    wrap.appendChild(done);
    return wrap;
  }

  const q = quizState.questions[quizState.index];
  wrap.appendChild(progressBar(quizState.index, quizState.questions.length, `Question ${quizState.index + 1} of ${quizState.questions.length} · Score ${quizState.score}`));

  wrap.appendChild(el("div", "quiz-cat-tag", q.card.category));
  wrap.appendChild(el("div", "quiz-question", q.card.front));

  const LETTERS = ["A", "B", "C", "D"];
  const options = el("div", "quiz-options");
  q.options.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.className = "btn option";
    const letter = el("span", "option-letter", LETTERS[idx]);
    const text = el("span", "option-text", opt);
    btn.appendChild(letter);
    btn.appendChild(text);
    if (q.selected !== null) {
      btn.disabled = true;
      if (opt === q.card.back) btn.classList.add("correct");
      else if (opt === q.selected) btn.classList.add("incorrect");
    }
    btn.addEventListener("click", () => selectQuizOption(opt));
    options.appendChild(btn);
  });
  wrap.appendChild(options);

  if (q.selected !== null) {
    const nextBtn = document.createElement("button");
    nextBtn.className = "btn primary next-btn";
    nextBtn.textContent = quizState.index + 1 < quizState.questions.length ? "Next" : "See Results";
    nextBtn.addEventListener("click", nextQuestion);
    wrap.appendChild(nextBtn);
  }

  return wrap;
}

// ---------- Browse ----------
function renderBrowse() {
  const wrap = el("div", "browse");

  const toolbar = el("div", "browse-toolbar");
  const search = document.createElement("input");
  search.type = "search";
  search.className = "search-input";
  search.placeholder = "Search questions or answers…";
  search.setAttribute("aria-label", "Search flashcards");
  search.value = browseState.search;
  search.addEventListener("input", () => {
    browseState.search = search.value;
    render();
    const refocused = root.querySelector(".search-input");
    if (refocused) {
      refocused.focus();
      refocused.setSelectionRange(refocused.value.length, refocused.value.length);
    }
  });
  toolbar.appendChild(search);

  const catSelect = document.createElement("select");
  catSelect.className = "scope-select";
  ["All", ...allCategories()].forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    if (cat === browseState.category) opt.selected = true;
    catSelect.appendChild(opt);
  });
  catSelect.addEventListener("change", () => {
    browseState.category = catSelect.value;
    render();
  });
  toolbar.appendChild(catSelect);

  const addBtn = document.createElement("button");
  addBtn.className = "btn primary add-card-btn";
  addBtn.textContent = "+ Add Card";
  addBtn.addEventListener("click", () => {
    addCardOpen = true;
    addCardError = "";
    render();
  });
  toolbar.appendChild(addBtn);
  wrap.appendChild(toolbar);

  const q = browseState.search.trim().toLowerCase();
  let cards = Store.allCards();
  if (browseState.category !== "All") cards = cards.filter(c => c.category === browseState.category);
  if (q) cards = cards.filter(c => c.front.toLowerCase().includes(q) || c.back.toLowerCase().includes(q));

  if (cards.length === 0) {
    wrap.appendChild(el("div", "empty-state", "No cards match your search."));
    return wrap;
  }

  const grouped = {};
  cards.forEach(c => {
    grouped[c.category] = grouped[c.category] || [];
    grouped[c.category].push(c);
  });

  const list = el("div", "browse-list");
  Object.keys(grouped).sort().forEach(cat => {
    const group = el("div", "browse-group");
    group.appendChild(el("h3", "", cat));
    grouped[cat].forEach(card => {
      const item = el("div", "browse-item");
      const text = el("div", "browse-text");
      text.innerHTML = `<strong>${escapeHtml(card.front)}</strong><span class="answer"> — ${escapeHtml(card.back)}</span>`;
      item.appendChild(text);

      const meta = el("div", "browse-meta");
      const box = Store.ensureCardEntry(card.id).box;
      meta.appendChild(el("span", "box-badge", box >= 4 ? "Mastered" : `Box ${box}`));
      meta.appendChild(starButton(card.id));
      if (card.custom) {
        const delBtn = document.createElement("button");
        delBtn.className = "delete-btn";
        delBtn.textContent = "×";
        delBtn.title = "Delete this card";
        delBtn.addEventListener("click", () => {
          if (confirm("Delete this card?")) {
            Store.deleteCustomCard(card.id);
            showToast("Card deleted.", "info");
            render();
          }
        });
        meta.appendChild(delBtn);
      }
      item.appendChild(meta);
      group.appendChild(item);
    });
    list.appendChild(group);
  });
  wrap.appendChild(list);
  return wrap;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Add card modal ----------
function renderAddCardModal() {
  const overlay = el("div", "modal-overlay");
  overlay.addEventListener("click", e => {
    if (e.target === overlay) {
      addCardOpen = false;
      render();
    }
  });

  const modal = el("div", "modal");
  modal.appendChild(el("h2", "modal-title", "Add a card"));

  const form = document.createElement("form");
  form.className = "modal-form";

  const catField = document.createElement("input");
  catField.name = "category";
  catField.placeholder = "Category (e.g. Economics)";
  catField.setAttribute("list", "category-options");
  catField.setAttribute("aria-label", "Category");
  catField.required = true;

  const datalist = document.createElement("datalist");
  datalist.id = "category-options";
  allCategories().forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    datalist.appendChild(opt);
  });

  const frontField = document.createElement("textarea");
  frontField.name = "front";
  frontField.placeholder = "Question / prompt";
  frontField.setAttribute("aria-label", "Question");
  frontField.required = true;

  const backField = document.createElement("input");
  backField.name = "back";
  backField.placeholder = "Answer";
  backField.setAttribute("aria-label", "Answer");
  backField.required = true;

  const expField = document.createElement("textarea");
  expField.name = "explanation";
  expField.placeholder = "Extra explanation (optional)";
  expField.setAttribute("aria-label", "Extra explanation (optional)");

  [catField, frontField, backField, expField].forEach(f => form.appendChild(f));
  form.appendChild(datalist);

  if (addCardError) modal.appendChild(el("div", "modal-error", addCardError));

  const actions = el("div", "modal-actions");
  const cancelBtn = document.createElement("button");
  cancelBtn.type = "button";
  cancelBtn.className = "btn secondary";
  cancelBtn.textContent = "Cancel";
  cancelBtn.addEventListener("click", () => {
    addCardOpen = false;
    render();
  });
  const saveBtn = document.createElement("button");
  saveBtn.type = "submit";
  saveBtn.className = "btn primary";
  saveBtn.textContent = "Save card";
  actions.appendChild(cancelBtn);
  actions.appendChild(saveBtn);

  form.addEventListener("submit", e => {
    e.preventDefault();
    submitAddCard(form);
  });

  form.appendChild(actions);
  modal.appendChild(form);
  overlay.appendChild(modal);
  return overlay;
}

// ---------- Stats ----------
function renderStats() {
  const wrap = el("div", "stats-view");

  const quizStats = Store.getQuizStats();
  const quickStats = el("div", "stats");
  quickStats.appendChild(statCard("Quiz attempts", quizStats.attempts, "due"));
  quickStats.appendChild(statCard("Avg. quiz score", quizStats.avgAccuracy === null ? "—" : `${quizStats.avgAccuracy}%`, "mastered"));
  quickStats.appendChild(statCard("Day streak", Store.streak.count || 0, "streak"));
  wrap.appendChild(quickStats);

  wrap.appendChild(el("h3", "section-title", "Review accuracy — last 14 days"));
  const trend = Store.getAccuracyTrend(14);
  const chart = el("div", "trend-chart");
  trend.forEach(d => {
    const col = el("div", "trend-col");
    const bar = document.createElement("div");
    bar.className = "trend-bar";
    bar.style.height = d.pct === null ? "4px" : `${Math.max(6, d.pct)}%`;
    bar.title = d.pct === null ? `${d.date}: no reviews` : `${d.date}: ${d.pct}% (${d.total} reviews)`;
    if (d.pct === null) bar.classList.add("trend-empty");
    col.appendChild(bar);
    chart.appendChild(col);
  });
  wrap.appendChild(chart);

  wrap.appendChild(el("h3", "section-title", "Mastery by category"));
  const breakdown = Store.getCategoryBreakdown();
  const catList = el("div", "category-breakdown");
  breakdown.forEach(b => {
    const row = el("div", "category-row");
    row.appendChild(el("div", "category-name", b.category));
    row.appendChild(progressBar(b.mastered, b.total, `${b.mastered} / ${b.total} mastered`));
    catList.appendChild(row);
  });
  wrap.appendChild(catList);

  wrap.appendChild(el("h3", "section-title", "Activity — last 12 weeks"));
  wrap.appendChild(renderFullHeatmap());

  return wrap;
}

function renderFullHeatmap() {
  const data = Store.getActivityHeatmap(84);
  const grid = el("div", "heatmap heatmap-full");
  data.forEach(d => {
    const cell = document.createElement("div");
    const level = d.count === 0 ? 0 : d.count < 2 ? 1 : d.count < 4 ? 2 : 3;
    cell.className = `heat-cell heat-${level}`;
    cell.title = `${d.date}: ${d.count} action${d.count === 1 ? "" : "s"}`;
    grid.appendChild(cell);
  });
  return grid;
}

// ---------- Settings ----------
function renderSettings() {
  const wrap = el("div", "settings-view");

  // Account (dummy Supabase signup/login demo)
  const accountSection = el("div", "settings-section");
  accountSection.appendChild(el("h3", "section-title", "Account"));

  const user = Auth.getUser();
  if (user) {
    accountSection.appendChild(el("p", "hint", `Signed in as ${escapeHtml(user.email)}.`));
    const signOutBtn = document.createElement("button");
    signOutBtn.className = "btn secondary";
    signOutBtn.textContent = "Log out";
    signOutBtn.addEventListener("click", submitSignOut);
    accountSection.appendChild(signOutBtn);
  } else {
    accountSection.appendChild(el("p", "hint", "You're browsing without an account."));
    const signInBtn = document.createElement("button");
    signInBtn.className = "btn primary";
    signInBtn.textContent = "Sign in";
    signInBtn.addEventListener("click", () => {
      authScreenSkipped = false;
      sessionStorage.removeItem("recall_guest");
      render();
    });
    accountSection.appendChild(signInBtn);
  }
  wrap.appendChild(accountSection);

  // Theme
  const themeSection = el("div", "settings-section");
  themeSection.appendChild(el("h3", "section-title", "Appearance"));
  const themeRow = el("div", "theme-row");
  ["dark", "light"].forEach(mode => {
    const btn = document.createElement("button");
    btn.className = "btn secondary" + (Store.getSettings().theme === mode ? " active-theme" : "");
    btn.textContent = mode === "dark" ? "Dark" : "Light";
    btn.addEventListener("click", () => {
      Store.setSetting("theme", mode);
      document.documentElement.setAttribute("data-theme", mode);
      render();
    });
    themeRow.appendChild(btn);
  });
  themeSection.appendChild(themeRow);
  wrap.appendChild(themeSection);

  // Daily goal
  const goalSection = el("div", "settings-section");
  goalSection.appendChild(el("h3", "section-title", "Daily goal"));
  const goalInput = document.createElement("input");
  goalInput.type = "number";
  goalInput.min = "1";
  goalInput.className = "goal-input";
  goalInput.setAttribute("aria-label", "Daily goal, number of cards");
  goalInput.value = Store.getSettings().dailyGoal || 15;
  goalInput.addEventListener("change", () => {
    const v = Math.max(1, parseInt(goalInput.value, 10) || 15);
    Store.setSetting("dailyGoal", v);
    showToast("Daily goal updated.", "success");
  });
  goalSection.appendChild(goalInput);
  goalSection.appendChild(el("p", "hint", "Cards to review per day to keep your streak."));
  wrap.appendChild(goalSection);

  // Data
  const dataSection = el("div", "settings-section");
  dataSection.appendChild(el("h3", "section-title", "Your data"));
  dataSection.appendChild(el("p", "hint", "Everything is stored locally in this browser only — nothing is sent to a server. Export a backup before clearing your browser data."));

  const dataRow = el("div", "data-row");
  const exportBtn = document.createElement("button");
  exportBtn.className = "btn secondary";
  exportBtn.textContent = "Export backup";
  exportBtn.addEventListener("click", () => {
    const blob = new Blob([Store.exportData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `recall-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast("Backup downloaded.", "success");
  });
  dataRow.appendChild(exportBtn);

  const importBtn = document.createElement("button");
  importBtn.className = "btn secondary";
  importBtn.textContent = "Import backup";
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = "application/json";
  fileInput.style.display = "none";
  fileInput.addEventListener("change", () => {
    const file = fileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = Store.importData(String(reader.result));
      if (result.ok) {
        showToast("Backup restored.", "success");
        quizState = null;
        reviewQueue = [];
        navigate("home");
      } else {
        showToast(result.error, "error");
      }
    };
    reader.readAsText(file);
  });
  importBtn.addEventListener("click", () => fileInput.click());
  dataRow.appendChild(importBtn);
  dataRow.appendChild(fileInput);
  dataSection.appendChild(dataRow);

  const resetBtn = document.createElement("button");
  resetBtn.className = "btn danger";
  resetBtn.textContent = "Reset all progress";
  resetBtn.addEventListener("click", () => {
    if (confirm("This clears all progress, custom cards and stats. This can't be undone. Continue?")) {
      Store.resetProgress();
      quizState = null;
      reviewQueue = [];
      showToast("Progress reset.", "info");
      navigate("home");
    }
  });
  dataSection.appendChild(resetBtn);
  wrap.appendChild(dataSection);

  return wrap;
}

Auth.onChange(render);
render();
