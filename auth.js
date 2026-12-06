// Dummy Supabase auth demo. Signup/login only — none of the flashcard
// data (store.js / localStorage) depends on this or is synced anywhere.

const SUPABASE_URL = "https://ienqlealhflkekrxgoyf.supabase.co";
const SUPABASE_KEY = "sb_publishable_A1MnB6mMDBmYNlsLRunQNQ_KxPC_taN";

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

const Auth = (() => {
  let currentUser = null;
  let loading = true;
  const listeners = [];

  function notify() {
    listeners.forEach(fn => fn());
  }

  supabaseClient.auth.getSession().then(({ data }) => {
    currentUser = data.session?.user || null;
    loading = false;
    notify();
  });

  supabaseClient.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    notify();
  });

  async function signUp(email, password) {
    const { data, error } = await supabaseClient.auth.signUp({ email, password });
    if (error) return { ok: false, error: error.message };
    currentUser = data.user;
    return { ok: true, needsConfirmation: !data.session };
  }

  async function signIn(email, password) {
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: error.message };
    currentUser = data.user;
    return { ok: true };
  }

  async function signOut() {
    await supabaseClient.auth.signOut();
    currentUser = null;
  }

  function getUser() {
    return currentUser;
  }

  function isLoading() {
    return loading;
  }

  function onChange(fn) {
    listeners.push(fn);
  }

  return { signUp, signIn, signOut, getUser, isLoading, onChange };
})();
