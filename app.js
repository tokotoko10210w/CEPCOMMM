(() => {
  const form = document.getElementById('register-form');
  const message = document.getElementById('form-message');
  document.getElementById('year').textContent = new Date().getFullYear();
  const cfg = window.CEPCOM_CONFIG || {};
  const configured = cfg.SUPABASE_URL && !cfg.SUPABASE_URL.startsWith('YOUR_') && cfg.SUPABASE_ANON_KEY && !cfg.SUPABASE_ANON_KEY.startsWith('YOUR_');
  const setMessage = (text, ok=false) => { message.textContent = text; message.className = 'form-message' + (ok ? ' success' : ''); };
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const first_name = form.firstName.value.trim();
    const last_name = form.lastName.value.trim();
    const email = form.email.value.trim().toLowerCase();
    if (!first_name || !last_name || !email) return setMessage('გთხოვ, ყველა ველი შეავსე.');
    if (!configured) return setMessage('საიტი ჯერ დასაკავშირებელია. იხილე README ფაილი — საჭიროა Supabase-ის კონფიგურაცია.');
    const button = form.querySelector('button'); button.disabled = true; button.querySelector('span').textContent = 'იგზავნება...';
    try {
      const client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
      const { data, error } = await client.from('registrations').insert({ first_name, last_name, email }).select('id').single();
      if (error) throw error;
      // Email delivery is best-effort: the registration remains saved if the email provider is not configured.
      try { await client.functions.invoke('send-registration-email', { body: { first_name, last_name, email } }); } catch (mailError) { console.warn('Email notification was not sent:', mailError); }
      form.reset(); setMessage('რეგისტრაცია წარმატებით დასრულდა! მადლობის წერილი ელფოსტაზე გამოგეგზავნება.', true);
    } catch (error) {
      console.error(error);
      setMessage(error.message?.includes('duplicate') ? 'ეს ელფოსტა უკვე დარეგისტრირებულია.' : 'რეგისტრაცია ვერ შესრულდა. სცადე მოგვიანებით.');
    } finally { button.disabled = false; button.querySelector('span').textContent = 'რეგისტრაცია'; }
  });
})();
