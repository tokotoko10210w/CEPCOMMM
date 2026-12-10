import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  try {
    const { first_name, last_name, email } = await req.json();
    if (typeof first_name !== "string" || typeof last_name !== "string" || typeof email !== "string" ||
        first_name.trim().length < 1 || first_name.length > 60 || last_name.trim().length < 1 || last_name.length > 60 ||
        email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(JSON.stringify({ error: "Invalid registration data" }), { status: 400, headers: { ...cors, "Content-Type": "application/json" } });
    }
    const key = Deno.env.get("RESEND_API_KEY");
    const from = Deno.env.get("EMAIL_FROM");
    if (!key || !from) return new Response(JSON.stringify({ error: "Email provider is not configured" }), { status: 503, headers: { ...cors, "Content-Type": "application/json" } });
    const fullName = `${first_name.trim()} ${last_name.trim()}`;
    const send = async (to: string, subject: string, html: string) => {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [to], subject, html }),
      });
      if (!response.ok) throw new Error(`Email provider error: ${await response.text()}`);
    };
    const safe = (s: string) => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]!));
    await Promise.all([
      send(email.trim(), "მადლობა CEPCOM-ზე რეგისტრაციისთვის!", `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:30px;color:#20283b"><h1><span style="color:#ed4f9b">CEP</span><span style="color:#438cf4">COM</span></h1><h2>მადლობა რეგისტრაციისთვის, ${safe(first_name.trim())}!</h2><p>შენი რეგისტრაცია წარმატებით მივიღეთ. მოხარულები ვართ, რომ შემოგვიერთდი.</p></div>`),
      send("cepcom00@gmail.com", "CEPCOM — ახალი რეგისტრაცია", `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;padding:30px;color:#20283b"><h2>ახალი რეგისტრაცია</h2><p><b>სახელი და გვარი:</b> ${safe(fullName)}</p><p><b>ელფოსტა:</b> ${safe(email.trim())}</p></div>`),
    ]);
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { ...cors, "Content-Type": "application/json" } });
  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ error: "Could not send notification emails" }), { status: 500, headers: { ...cors, "Content-Type": "application/json" } });
  }
});
