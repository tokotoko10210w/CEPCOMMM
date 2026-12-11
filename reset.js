(() => {
  const cfg = window.CEPCOM_CONFIG || {};
  const form = document.getElementById('reset-form');
  const message = document.getElementById('reset-message');
  const say = (text, ok=false) => { message.textContent = text; message.className = 'form-message' + (ok ? ' success' : ''); };
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const token = document.getElementById('reset-token').value;
    const password = document.getElementById('new-password').value;
    const confirm = document.getElementById('confirm-password').value;
    if (password.length < 12) return say('პაროლი მინიმუმ 12 სიმბოლოს უნდა შეიცავდეს.');
    if (password !== confirm) return say('პაროლები ერთმანეთს არ ემთხვევა.');
    if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) return say('Supabase-ის კონფიგურაცია ვერ მოიძებნა.');
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    say('მიმდინარეობს პაროლის შეცვლა...');
    try {
      const response = await fetch(`${cfg.SUPABASE_URL}/functions/v1/admin-reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': cfg.SUPABASE_ANON_KEY, 'Authorization': `Bearer ${cfg.SUPABASE_ANON_KEY}` },
        body: JSON.stringify({ reset_token: token, new_password: password })
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'პაროლის შეცვლა ვერ მოხერხდა.');
      form.reset();
      say('პაროლი წარმატებით შეიცვალა. ახლა შედი ადმინისტრატორის გვერდზე ახალი პაროლით.', true);
    } catch (error) {
      say(error.message || 'შეცდომა მოხდა. გადაამოწმე კოდი და სცადე თავიდან.');
    } finally { button.disabled = false; }
  });
})();
