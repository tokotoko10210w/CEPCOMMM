import { createClient } from 'npm:@supabase/supabase-js@2';

const ALLOWED_ORIGIN = 'https://tokotoko10210w.github.io';
const ADMIN_EMAIL = 'cepcom00@gmail.com';
const encoder = new TextEncoder();

function cors(origin: string): HeadersInit {
  return { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Vary': 'Origin' };
}
function reply(body: Record<string, unknown>, status: number, origin: string) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(origin), 'Content-Type': 'application/json' } });
}
async function digest(value: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)));
}
function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin') || '';
  if (origin !== ALLOWED_ORIGIN) return new Response('Origin not allowed', { status: 403 });
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors(origin) });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405, origin);

  const expectedToken = Deno.env.get('CEPCOM_ADMIN_RESET_TOKEN');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  // Current Supabase projects expose named secret keys; older projects may also expose the legacy service-role variable.
  let adminKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!adminKey) {
    try {
      const secretKeys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
      adminKey = secretKeys.default;
    } catch { /* leave unset and fail closed below */ }
  }
  if (!expectedToken || expectedToken.length < 32 || !supabaseUrl || !adminKey) {
    console.error('Admin password reset secrets are not configured safely.');
    return reply({ error: 'პაროლის შეცვლის სერვისი ჯერ არ არის გამართული.' }, 503, origin);
  }
  try {
    const body = await req.json();
    const suppliedToken = typeof body?.reset_token === 'string' ? body.reset_token : '';
    const newPassword = typeof body?.new_password === 'string' ? body.new_password : '';
    if (!suppliedToken || !constantTimeEqual(await digest(suppliedToken), await digest(expectedToken))) {
      return reply({ error: 'საიდუმლო კოდი არასწორია.' }, 401, origin);
    }
    if (newPassword.length < 12 || newPassword.length > 128) {
      return reply({ error: 'პაროლი უნდა შეიცავდეს 12-დან 128 სიმბოლომდე.' }, 400, origin);
    }
    const admin = createClient(supabaseUrl, adminKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (listError) throw listError;
    const user = data.users.find((candidate) => candidate.email?.toLowerCase() === ADMIN_EMAIL);
    if (!user) return reply({ error: 'ადმინისტრატორის ანგარიში ვერ მოიძებნა.' }, 404, origin);
    const { error: updateError } = await admin.auth.admin.updateUserById(user.id, { password: newPassword });
    if (updateError) throw updateError;
    return reply({ success: true }, 200, origin);
  } catch (error) {
    console.error('Admin password reset failed:', error);
    return reply({ error: 'პაროლის შეცვლა ვერ მოხერხდა. შეამოწმე Supabase-ის ფუნქციის ლოგები.' }, 500, origin);
  }
});
