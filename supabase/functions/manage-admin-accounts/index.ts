import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const publicClient = createClient(supabaseUrl, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const adminClient = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const allowedOrigins = new Set([
  "https://reservation-room-eta.vercel.app",
  "http://localhost:3000",
]);

function response(body: unknown, status = 200, origin = "") {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": allowedOrigins.has(origin) ? origin : "https://reservation-room-eta.vercel.app",
      "Access-Control-Allow-Headers": "authorization, apikey, x-client-info, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Vary": "Origin",
    },
  });
}
function fail(message: string, status = 400) {
  return { error: message, status };
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("Origin") ?? "";
  if (request.method === "OPTIONS") return response("ok", 200, origin);
  if (request.method !== "POST") return response({ error: "Metode tidak didukung." }, 405, origin);

  try {
    const authorization = request.headers.get("Authorization");
    const token = authorization?.replace(/^Bearer\s+/i, "");
    if (!token) return response({ error: "Sesi admin diperlukan." }, 401, origin);

    const { data: authData, error: authError } = await publicClient.auth.getUser(token);
    if (authError || !authData.user) return response({ error: "Sesi admin tidak valid atau sudah berakhir." }, 401, origin);

    const { data: caller, error: callerError } = await adminClient
      .from("profiles")
      .select("role, is_active")
      .eq("id", authData.user.id)
      .maybeSingle();
    if (callerError || caller?.role !== "admin" || caller.is_active !== true) {
      return response({ error: "Akses hanya tersedia untuk administrator aktif." }, 403, origin);
    }

    const body = await request.json().catch(() => ({}));
    const action = body?.action;

    if (action === "list") {
      const { data, error } = await adminClient
        .from("profiles")
        .select("id, display_name, email, is_active, created_at")
        .eq("role", "admin")
        .order("created_at", { ascending: true });
      if (error) return response({ error: "Daftar administrator belum dapat dimuat." }, 500, origin);
      return response({ accounts: data ?? [] }, 200, origin);
    }

    if (action === "create") {
      const displayName = String(body?.display_name ?? "").trim();
      const email = String(body?.email ?? "").trim().toLowerCase();
      if (displayName.length < 2 || displayName.length > 100) {
        return response({ error: "Nama harus terdiri dari 2 sampai 100 karakter." }, 400, origin);
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return response({ error: "Masukkan alamat email yang valid." }, 400, origin);
      }
      const { data: invited, error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(email, {
        data: { display_name: displayName },
        redirectTo: "https://reservation-room-eta.vercel.app/?invite=1",
      });
      if (inviteError || !invited.user) {
        return response({ error: inviteError?.message ?? "Undangan admin gagal dibuat." }, 400, origin);
      }
      const { error: profileError } = await adminClient.from("profiles").upsert({
        id: invited.user.id,
        display_name: displayName,
        email: invited.user.email ?? email,
        role: "admin",
        is_active: true,
        updated_at: new Date().toISOString(),
      }, { onConflict: "id" });
      if (profileError) {
        await adminClient.auth.admin.deleteUser(invited.user.id);
        return response({ error: "Undangan dibuat, tetapi profil administrator gagal disimpan. Coba lagi." }, 500, origin);
      }
      return response({ message: "Undangan administrator telah dikirim.", id: invited.user.id }, 201, origin);
    }

    if (action === "update") {
      const id = String(body?.id ?? "");
      const displayName = String(body?.display_name ?? "").trim();
      const email = String(body?.email ?? "").trim().toLowerCase();
      const isActive = body?.is_active === true;
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
        return response({ error: "Akun administrator tidak valid." }, 400, origin);
      }
      if (displayName.length < 2 || displayName.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return response({ error: "Nama atau alamat email tidak valid." }, 400, origin);
      }
      const { data: target, error: targetError } = await adminClient.from("profiles")
        .select("id, email, role, is_active").eq("id", id).maybeSingle();
      if (targetError || target?.role !== "admin") return response({ error: "Akun administrator tidak ditemukan." }, 404, origin);
      if (id === authData.user.id && !isActive) return response({ error: "Akun yang sedang digunakan tidak dapat dinonaktifkan." }, 400, origin);
      if (target.is_active && !isActive) {
        const { count, error } = await adminClient.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin").eq("is_active", true);
        if (error || (count ?? 0) <= 1) return response({ error: "Minimal harus ada satu administrator aktif." }, 400, origin);
      }

      const { data: authUpdate, error: authUpdateError } = await adminClient.auth.admin.updateUserById(id, {
        email,
        user_metadata: { display_name: displayName },
        ban_duration: isActive ? "none" : "876000h",
      });
      if (authUpdateError || !authUpdate.user) return response({ error: authUpdateError?.message ?? "Akun tidak dapat diperbarui." }, 400, origin);
      const { error: profileUpdateError } = await adminClient.from("profiles").update({
        display_name: displayName,
        email: authUpdate.user.email ?? email,
        is_active: isActive,
        updated_at: new Date().toISOString(),
      }).eq("id", id).eq("role", "admin");
      if (profileUpdateError) return response({ error: "Data Auth berubah, tetapi profil belum tersinkron. Hubungi pengelola." }, 500, origin);
      return response({ message: "Akun administrator berhasil diperbarui." }, 200, origin);
    }

    if (action === "delete") {
      const id = String(body?.id ?? "");
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
        return response({ error: "Akun administrator tidak valid." }, 400, origin);
      }
      if (id === authData.user.id) return response({ error: "Akun yang sedang digunakan tidak dapat dihapus." }, 400, origin);
      const { data: target, error: targetError } = await adminClient.from("profiles")
        .select("id, role, is_active").eq("id", id).maybeSingle();
      if (targetError || target?.role !== "admin") return response({ error: "Akun administrator tidak ditemukan." }, 404, origin);
      if (target.is_active) {
        const { count, error } = await adminClient.from("profiles").select("id", { count: "exact", head: true }).eq("role", "admin").eq("is_active", true);
        if (error || (count ?? 0) <= 1) return response({ error: "Administrator aktif terakhir tidak dapat dihapus." }, 400, origin);
      }
      await adminClient.auth.admin.updateUserById(id, { ban_duration: "876000h" });
      const { error: deleteError } = await adminClient.auth.admin.deleteUser(id);
      if (deleteError) return response({ error: deleteError.message }, 400, origin);
      return response({ message: "Akun administrator berhasil dihapus." }, 200, origin);
    }

    return response({ error: "Aksi administrator tidak dikenali." }, 400, origin);
  } catch {
    return response({ error: "Terjadi kesalahan saat mengelola akun administrator." }, 500, origin);
  }
});
