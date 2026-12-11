"use client";

import Image from "next/image";
import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Check, ChevronLeft, ChevronRight,
  Church, Clock3, Copy, DoorOpen, LayoutDashboard, ListFilter, LogOut, Mail, MapPin, Menu,
  MoreHorizontal, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, Upload, Users, X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Room = { id: string; name: string; capacity: number; location: string; image: string; features: string[]; eyebrow?: string; headline?: string; summary?: string; description?: string };
type AdminAccount = { id: string; display_name: string; email: string | null; is_active: boolean; created_at: string };
type AdminAccountDraft = { id?: string; display_name: string; email: string; is_active: boolean };
type Request = { id: string; tracking: string; email: string; name: string; group: string; room: string; date: string; start: string; end: string; attendees: number; purpose: string; status: "Dalam tinjauan" | "Disetujui" | "Ditolak" | "Dibatalkan"; submitted: string; phone?: string; decisionNote?: string };
type Page = "home" | "rooms" | "room" | "schedule" | "details" | "submitted" | "track" | "status" | "login" | "password-recovery" | "rules";
type AdminSection = "Dashboard" | "Kalender" | "Reservasi" | "Ruang" | "Pemohon" | "Pengaturan";

const publicSteps = ["Pilih ruangan dan waktu", "Kirim permintaan", "Tunggu persetujuan", "Cek email Anda"];
const times = ["08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00"];
const adminNav: { label: AdminSection; icon: typeof LayoutDashboard }[] = [
  { label: "Dashboard", icon: LayoutDashboard }, { label: "Kalender", icon: CalendarDays },
  { label: "Reservasi", icon: ListFilter }, { label: "Ruang", icon: DoorOpen },
  { label: "Pemohon", icon: Users }, { label: "Pengaturan", icon: Settings },
];

function formatDate(date: string, options: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long", year: "numeric" }) {
  return new Intl.DateTimeFormat("id-ID", options).format(new Date(`${date}T12:00:00`));
}
function roomImage(room: Room) { return room.image.startsWith("data:") ? room.image : `/assets/${room.image}`; }
function Brand() {
  return <span className="brand-lockup"><Image src="/assets/church-logo.svg" alt="" width={29} height={38} /><span><b>Gereja Paroki</b><small>St. Yohanes Rasul Pringwulung</small></span></span>;
}
function StatusBadge({ status }: { status: Request["status"] }) {
  const variant = status === "Dalam tinjauan" ? "pending" : status === "Ditolak" || status === "Dibatalkan" ? "rejected" : "approved";
  return <Badge className={`status-badge ${variant}`}>{status}</Badge>;
}
function PageHeading({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return <div className="page-heading">{eyebrow && <p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1>{description && <p className="description">{description}</p>}</div>;
}
function PublicHeader({ page, navigate }: { page: Page; navigate: (page: Page) => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const mobileLinks: { label: string; target: Page; icon: typeof Church }[] = [
    { label: "Beranda", target: "home", icon: Church },
    { label: "Jelajahi ruangan", target: "rooms", icon: DoorOpen },
    { label: "Lacak reservasi", target: "track", icon: Search },
    { label: "Masuk staf", target: "login", icon: Users },
  ];
  return <>
    <header className="public-header">
      <button className="brand-button" onClick={() => navigate("home")} aria-label="Beranda"><Brand /></button>
      <nav className="public-nav" aria-label="Navigasi utama">
        <Button className={`public-nav-link ${page === "rooms" ? "is-active" : ""}`} variant="ghost" size="sm" aria-current={page === "rooms" ? "page" : undefined} onClick={() => navigate("rooms")}>Jelajahi ruangan</Button>
        <span className="nav-spacer" />
        <Button className={`public-nav-link ${page === "track" ? "is-active" : ""}`} variant="ghost" size="sm" aria-current={page === "track" ? "page" : undefined} onClick={() => navigate("track")}>Lacak reservasi</Button>
        <Button className="public-nav-book" size="sm" onClick={() => navigate("rooms")}>Pesan ruangan <ArrowRight /></Button>
      </nav>
      <Button className="mobile-room-link" variant="outline" size="sm" aria-haspopup="dialog" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><Menu className="size-4" /> Menu</Button>
    </header>
    <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
      <DialogContent className="mobile-menu-dialog" aria-describedby="mobile-menu-description">
        <DialogHeader className="mobile-menu-heading"><DialogTitle>Menu navigasi</DialogTitle><DialogDescription id="mobile-menu-description">Pilih halaman yang ingin Anda buka.</DialogDescription></DialogHeader>
        <nav className="mobile-menu-links" aria-label="Navigasi mobile">
          {mobileLinks.map(({ label, target, icon: Icon }) => <button type="button" className={`mobile-menu-item ${page === target ? "is-active" : ""}`} aria-current={page === target ? "page" : undefined} key={target} onClick={() => { navigate(target); setMenuOpen(false); }}><Icon /><span>{label}</span><ArrowRight /></button>)}
        </nav>
        <Button className="mobile-menu-book" onClick={() => { navigate("rooms"); setMenuOpen(false); }}>Pesan ruangan <ArrowRight /></Button>
      </DialogContent>
    </Dialog>
  </>;
}
function PublicFooter({ navigate, settings }: { navigate: (page: Page) => void; settings: { church: string; email: string; address: string; hours: string; phone: string } }) {
  return <footer className="public-footer">
    <div className="footer-inner">
      <div className="footer-brand"><button className="brand-button" onClick={() => navigate("home")} aria-label="Kembali ke beranda"><Brand /></button><p>Ruang yang nyaman untuk pertemuan, pelayanan, dan kegiatan komunitas paroki.</p></div>
      <nav className="footer-column" aria-label="Jelajahi"><h2>Jelajahi</h2><button onClick={() => navigate("home")}>Beranda</button><button onClick={() => navigate("rooms")}>Semua ruangan</button><button onClick={() => navigate("rules")}>Tata tertib</button></nav>
      <nav className="footer-column" aria-label="Bantuan"><h2>Bantuan</h2><button onClick={() => navigate("track")}>Lacak reservasi</button><button onClick={() => navigate("login")}>Masuk staf</button><a href={`mailto:${settings.email}`}>Hubungi sekretariat</a></nav>
      <address className="footer-address"><h2>Kunjungi sekretariat</h2><p>{settings.address}</p><a href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`}>{settings.phone}</a><span>{settings.hours}</span></address>
    </div>
    <div className="footer-bottom"><span>© {settings.church}</span><span>Diberdayakan oleh Tim Bidang Rumah Tangga</span></div>
  </footer>;
}
function RoomTile({ room, onChoose }: { room: Room; onChoose: () => void }) {
  return <button className="room-tile" onClick={onChoose}><Image src={roomImage(room)} alt={room.name} width={460} height={250} unoptimized={room.image.startsWith("data:")} /><span className="room-tile-body"><span className="room-tile-heading"><b>{room.name}</b><small>{room.capacity} orang</small></span><span className="room-location"><MapPin /> {room.location}</span><span className="room-tile-action">Lihat detail ruangan <ChevronRight /></span></span></button>;
}

export function ChurchBookingApp() {
  const [page, setPage] = useState<Page>("home");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [activeRoomId, setActiveRoomId] = useState("");
  const [roomSearch, setRoomSearch] = useState("");
  const [roomCapacityFilter, setRoomCapacityFilter] = useState("Semua");
  const [date, setDate] = useState("2026-12-12");
  const [month, setMonth] = useState(11);
  const [slot, setSlot] = useState("14:00");
  const [requests, setRequests] = useState<Request[]>([]);
  const [selected, setSelected] = useState<Request | null>(null);
  const [trackCode, setTrackCode] = useState("");
  const [trackEmail, setTrackEmail] = useState("");
  const [trackError, setTrackError] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [admin, setAdmin] = useState(false);
  const [adminUser, setAdminUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [recoverySent, setRecoverySent] = useState(false);
  const recoveryInProgressRef = useRef(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordUpdateError, setPasswordUpdateError] = useState("");
  const [passwordUpdateBusy, setPasswordUpdateBusy] = useState(false);
  const [adminSection, setAdminSection] = useState<AdminSection>("Dashboard");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [adminFilter, setAdminFilter] = useState("Semua");
  const [adminSearch, setAdminSearch] = useState("");
  const [calendarMode, setCalendarMode] = useState<"Bulan" | "Hari">("Bulan");
  const [dialog, setDialog] = useState<"review" | "room" | "new-booking" | "person" | "admin-account" | null>(null);
  const [adminAccounts, setAdminAccounts] = useState<AdminAccount[]>([]);
  const [adminAccountsLoading, setAdminAccountsLoading] = useState(false);
  const [adminAccountsBusy, setAdminAccountsBusy] = useState(false);
  const [adminAccountsError, setAdminAccountsError] = useState("");
  const [draftAdminAccount, setDraftAdminAccount] = useState<AdminAccountDraft | null>(null);
  const [draftRoom, setDraftRoom] = useState<Room | null>(null);
  const [roomImageUpload, setRoomImageUpload] = useState<string | null>(null);
  const [roomImageError, setRoomImageError] = useState("");
  const [toast, setToast] = useState("");
  const [settings, setSettings] = useState({ church: "Gereja Paroki St. Yohanes Rasul Pringwulung", email: "office@st-yohanes.example", address: "Jl. Empu Panuluh No.377A, Pringwulung, Condongcatur, Sleman, Yogyakarta 55283", hours: "Senin – Jumat, 09.00–16.00", phone: "+62 274 555 0142" });

  const activeRoom = rooms.find(room => room.id === activeRoomId) ?? null;
  const filteredRequests = useMemo(() => requests.filter(request =>
    (adminFilter === "Semua" || request.status === adminFilter) &&
    `${request.id} ${request.name} ${request.room} ${request.purpose} ${request.email}`.toLowerCase().includes(adminSearch.toLowerCase())
  ), [requests, adminFilter, adminSearch]);

  useEffect(() => {
    try {
      if (localStorage.getItem("church-demo-data-cleared-v1") !== "true") {
        localStorage.removeItem("church-requests");
        localStorage.removeItem("church-rooms");
        localStorage.setItem("church-demo-data-cleared-v1", "true");
      }
      const storedRequests = localStorage.getItem("church-requests");
      const storedSettings = localStorage.getItem("church-settings");
      const storedRooms = localStorage.getItem("church-rooms");
      if (storedRequests) setRequests(JSON.parse(storedRequests) as Request[]);
      if (storedSettings) setSettings(current => ({ ...current, ...JSON.parse(storedSettings) as Partial<typeof current> }));
      if (storedRooms) {
        const parsedRooms = JSON.parse(storedRooms) as Room[];
        if (Array.isArray(parsedRooms)) setRooms(parsedRooms);
      }
    } catch { /* Ignore invalid browser preview data. */ }
  }, []);
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if ((event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && window.location.hash.includes("type=invite"))) && session?.user) {
        recoveryInProgressRef.current = true;
        setAdminUser(session.user);
        setAdmin(false);
        setPasswordUpdateError("");
        setPage("password-recovery");
        setAuthLoading(false);
      }
    });
    void (async () => {
      const { data: { user }, error } = await supabase.auth.getUser();
      if (!active) return;
      if (error || !user) {
        setAuthLoading(false);
        return;
      }

      if (window.location.hash.includes("type=invite")) recoveryInProgressRef.current = true;

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("id, role, is_active")
        .eq("id", user.id)
        .maybeSingle();
      if (!active) return;

      if (profileError || profile?.role !== "admin" || profile.is_active !== true) {
        await supabase.auth.signOut();
        setLoginError("Akun ini belum memiliki akses administrator.");
      } else {
        setAdminUser(user);
        if (recoveryInProgressRef.current) {
          setPage("password-recovery");
        } else {
          setAdmin(true);
        }
      }
      setAuthLoading(false);
    })();

    return () => { active = false; subscription.unsubscribe(); };
  }, []);
  useEffect(() => { if (toast) { const timer = window.setTimeout(() => setToast(""), 2600); return () => window.clearTimeout(timer); } }, [toast]);
  useEffect(() => { if (admin && adminSection === "Pengaturan") void loadAdminAccounts(); }, [admin, adminSection]);

  function navigate(next: Page) { setAdmin(false); setPage(next); setTrackError(""); setBookingError(""); window.scrollTo({ top: 0, behavior: "smooth" }); }
  function showAdmin(section: AdminSection = "Dashboard") { setAdmin(true); setAdminSection(section); setDialog(null); window.scrollTo({ top: 0 }); }
  async function handleAdminLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError("");
    setLoginBusy(true);
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setLoginError("Konfigurasi Supabase belum tersedia. Hubungi pengelola situs.");
      setLoginBusy(false);
      return;
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email: adminEmail.trim(), password: adminPassword });
    if (error || !data.user) {
      setLoginError("Email atau kata sandi tidak valid.");
      setLoginBusy(false);
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("id, role, is_active")
      .eq("id", data.user.id)
      .maybeSingle();
    if (profileError || profile?.role !== "admin" || profile.is_active !== true) {
      await supabase.auth.signOut();
      setLoginError("Akun ini belum diberi akses administrator.");
      setLoginBusy(false);
      return;
    }

    setAdminUser(data.user);
    setLoginBusy(false);
    showAdmin();
  }
  async function handlePasswordResetRequest() {
    setLoginError("");
    setRecoverySent(false);
    if (!adminEmail.trim()) {
      setLoginError("Masukkan email admin terlebih dahulu.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setLoginError("Konfigurasi Supabase belum tersedia. Hubungi pengelola situs.");
      return;
    }
    setLoginBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(adminEmail.trim(), { redirectTo: window.location.origin });
    if (error) setLoginError("Tautan reset belum dapat dikirim. Coba lagi beberapa saat lagi.");
    else setRecoverySent(true);
    setLoginBusy(false);
  }
  async function handlePasswordUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordUpdateError("");
    if (newPassword.length < 8) {
      setPasswordUpdateError("Kata sandi baru harus terdiri dari minimal 8 karakter.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordUpdateError("Konfirmasi kata sandi belum cocok.");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setPasswordUpdateError("Konfigurasi Supabase belum tersedia. Hubungi pengelola situs.");
      return;
    }
    setPasswordUpdateBusy(true);
    const { data, error } = await supabase.auth.updateUser({ password: newPassword });
    setPasswordUpdateBusy(false);
    if (error || !data.user) {
      setPasswordUpdateError("Kata sandi belum dapat diperbarui. Buka kembali tautan reset terbaru lalu coba lagi.");
      return;
    }
    setAdminUser(data.user);
    setNewPassword("");
    setConfirmNewPassword("");
    recoveryInProgressRef.current = false;
    showAdmin();
  }
  async function handleAdminLogout() {
    const supabase = getSupabaseBrowserClient();
    if (supabase) await supabase.auth.signOut();
    setAdminUser(null);
    setAdmin(false);
    setAdminSection("Dashboard");
    setPage("home");
  }
  async function adminAccountAction(action: string, payload: Record<string, unknown> = {}) {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) throw new Error("Konfigurasi Supabase belum tersedia.");
    const { data, error } = await supabase.functions.invoke("manage-admin-accounts", { body: { action, ...payload } });
    if (error) throw new Error(data?.error ?? "Permintaan belum dapat diproses. Silakan coba lagi.");
    if (data?.error) throw new Error(data.error);
    return data;
  }
  async function loadAdminAccounts() {
    setAdminAccountsLoading(true);
    setAdminAccountsError("");
    try {
      const data = await adminAccountAction("list");
      setAdminAccounts(data.accounts ?? []);
    } catch (error) {
      setAdminAccountsError(error instanceof Error ? error.message : "Daftar akun admin belum dapat dimuat.");
    } finally {
      setAdminAccountsLoading(false);
    }
  }
  function openAdminAccount(account?: AdminAccount) {
    setAdminAccountsError("");
    setDraftAdminAccount(account
      ? { id: account.id, display_name: account.display_name, email: account.email ?? "", is_active: account.is_active }
      : { display_name: "", email: "", is_active: true });
    setDialog("admin-account");
  }
  async function submitAdminAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draftAdminAccount) return;
    setAdminAccountsBusy(true);
    setAdminAccountsError("");
    try {
      const action = draftAdminAccount.id ? "update" : "create";
      await adminAccountAction(action, {
        ...(draftAdminAccount.id ? { id: draftAdminAccount.id } : {}),
        display_name: draftAdminAccount.display_name.trim(),
        email: draftAdminAccount.email.trim().toLowerCase(),
        is_active: draftAdminAccount.is_active,
      });
      setToast(draftAdminAccount.id ? "Akun administrator diperbarui." : "Undangan administrator dikirim ke email.");
      setDialog(null);
      setDraftAdminAccount(null);
      await loadAdminAccounts();
    } catch (error) {
      setAdminAccountsError(error instanceof Error ? error.message : "Akun admin belum dapat disimpan.");
    } finally {
      setAdminAccountsBusy(false);
    }
  }
  async function deleteAdminAccount(account: AdminAccount) {
    if (account.id === adminUser?.id) { setAdminAccountsError("Akun yang sedang digunakan tidak dapat dihapus."); return; }
    if (!window.confirm(`Hapus akun administrator ${account.email ?? account.display_name}? Akun ini tidak dapat dipulihkan.`)) return;
    setAdminAccountsBusy(true);
    setAdminAccountsError("");
    try {
      await adminAccountAction("delete", { id: account.id });
      setToast("Akun administrator dihapus.");
      await loadAdminAccounts();
    } catch (error) {
      setAdminAccountsError(error instanceof Error ? error.message : "Akun admin belum dapat dihapus.");
    } finally {
      setAdminAccountsBusy(false);
    }
  }
  function persistRequests(next: Request[]) { setRequests(next); localStorage.setItem("church-requests", JSON.stringify(next)); }
  function addRequest(request: Request) { const next = [request, ...requests]; persistRequests(next); setSelected(request); setPage("submitted"); setAdmin(false); }
  function uniqueCode() { return `LCK-${Array.from({ length: 3 }, () => Math.random().toString(36).slice(2, 6).toUpperCase()).join("-")}`; }
  function newId() { return `RSV-${new Date().getFullYear()}-${String(requests.length + 1).padStart(3, "0")}`; }
  function makeDecision(status: Request["status"]) {
    if (!selected) return;
    const note = (document.getElementById("decision-note") as HTMLTextAreaElement | null)?.value ?? "";
    const updated = { ...selected, status, decisionNote: note };
    persistRequests(requests.map(request => request.id === updated.id ? updated : request));
    setSelected(updated); setDialog(null); setToast(`Permintaan ${updated.id} ${status.toLowerCase()}.`);
  }
  function lookup(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const found = requests.find(request => request.tracking.toLowerCase() === trackCode.trim().toLowerCase() && request.email.toLowerCase() === trackEmail.trim().toLowerCase());
    if (!found) { setTrackError("Kode pelacakan atau email tidak cocok. Periksa kembali kedua isian, lalu coba lagi."); return; }
    setSelected(found); setTrackError(""); setPage("status");
  }
  function submitBooking(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const data = new FormData(e.currentTarget); const attendees = Number(data.get("attendees"));
    if (!activeRoom) { setBookingError("Belum ada ruangan yang tersedia untuk dipesan."); return; }
    if (attendees > activeRoom.capacity) { setBookingError(`Jumlah peserta melebihi kapasitas ${activeRoom.capacity} orang. Kurangi jumlah peserta atau pilih ruangan lain.`); return; }
    addRequest({ id: newId(), tracking: uniqueCode(), name: String(data.get("name")), email: String(data.get("email")), phone: String(data.get("phone")), group: String(data.get("group") || "Tamu"), purpose: String(data.get("purpose")), attendees, room: activeRoom.name, date, start: slot, end: `${String(Number(slot.slice(0, 2)) + 2).padStart(2, "0")}:00`, status: "Dalam tinjauan", submitted: "Hari ini" });
  }
  function submitRoom(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const data = new FormData(e.currentTarget);
    const edited: Room = { id: draftRoom?.id ?? `room-${Date.now()}`, name: String(data.get("name")), capacity: Number(data.get("capacity")), location: String(data.get("location")), image: roomImageUpload ?? draftRoom?.image ?? "church-entrance.png", features: String(data.get("features")).split(",").map(value => value.trim()).filter(Boolean), eyebrow: String(data.get("eyebrow") ?? "").trim(), headline: String(data.get("headline") ?? "").trim(), summary: String(data.get("summary") ?? "").trim(), description: String(data.get("description") ?? "").trim() };
    const next = draftRoom ? rooms.map(room => room.id === edited.id ? edited : room) : [...rooms, edited];
    try { localStorage.setItem("church-rooms", JSON.stringify(next)); }
    catch { setToast("Penyimpanan browser penuh. Coba gunakan foto dengan ukuran lebih kecil."); return; }
    setRooms(next); setRoomImageUpload(null); setRoomImageError(""); setDialog(null); setToast("Informasi ruangan disimpan.");
  }
  async function handleRoomImageChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setRoomImageError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setRoomImageError("Gunakan foto berformat JPG, PNG, atau WebP."); input.value = ""; return; }
    if (file.size > 8 * 1024 * 1024) { setRoomImageError("Ukuran foto maksimal 8 MB."); input.value = ""; return; }
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1440 / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.78));
      if (!blob) throw new Error("Gagal mengolah foto");
      if (blob.size > 1.2 * 1024 * 1024) { setRoomImageError("Foto terlalu besar setelah diproses. Pilih foto lain yang lebih sederhana."); input.value = ""; return; }
      const reader = new FileReader(); reader.onload = () => setRoomImageUpload(String(reader.result)); reader.readAsDataURL(blob);
    } catch { setRoomImageError("Foto tidak dapat dibaca. Coba pilih file gambar lain."); input.value = ""; }
  }
  function submitAdminBooking(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!rooms.length) { setToast("Tambahkan ruangan sebelum membuat reservasi."); return; }
    const data = new FormData(e.currentTarget); const room = String(data.get("room"));
    const request: Request = { id: newId(), tracking: uniqueCode(), name: String(data.get("name")), email: String(data.get("email")), group: "Reservasi kantor", purpose: String(data.get("purpose")), attendees: 1, room, date: String(data.get("date")), start: String(data.get("start")), end: String(data.get("end")), status: "Disetujui", submitted: "Hari ini" };
    persistRequests([request, ...requests]); setDialog(null); setToast("Reservasi baru berhasil dibuat.");
  }
  function setStatusForSelected(status: Request["status"]) {
    if (!selected) return; const updated = { ...selected, status }; persistRequests(requests.map(request => request.id === updated.id ? updated : request)); setSelected(updated); setToast(`Status diperbarui: ${status}.`);
  }

  function renderCalendar() {
    const startDay = new Date(2026, month, 1).getDay(); const days = new Date(2026, month + 1, 0).getDate();
    const monthLabel = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date(2026, month, 1));
    const cells = Array.from({ length: startDay }, (_, i) => <div key={`blank-${i}`} />);
    for (let day = 1; day <= days; day++) {
      const iso = `2026-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const past = new Date(`${iso}T12:00:00`) < new Date("2026-12-08T00:00:00");
      cells.push(<button type="button" key={iso} className={`calendar-day ${date === iso ? "selected" : ""}`} disabled={past} onClick={() => setDate(iso)}>{day}</button>);
    }
    return <div className="calendar-box"><div className="calendar-title"><Button variant="outline" size="icon" aria-label="Bulan sebelumnya" onClick={() => setMonth(Math.max(0, month - 1))}><ChevronLeft /></Button><b>{monthLabel}</b><Button variant="outline" size="icon" aria-label="Bulan berikutnya" onClick={() => setMonth(Math.min(11, month + 1))}><ChevronRight /></Button></div><div className="calendar-grid">{["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map(day => <span className="calendar-weekday" key={day}>{day}</span>)}{cells}</div></div>;
  }

  function requestTable(items: Request[], showAction = true) {
    return <div className="table-scroll"><Table><TableHeader><TableRow><TableHead>Tanggal reservasi</TableHead><TableHead>Ruangan</TableHead><TableHead>Waktu</TableHead><TableHead>Pemohon</TableHead><TableHead>Status</TableHead>{showAction && <TableHead><span className="sr-only">Tindakan</span></TableHead>}</TableRow></TableHeader><TableBody>{items.length ? items.map(request => <TableRow key={request.id} className="clickable-row" onClick={() => { setSelected(request); setDialog("review"); }}><TableCell>{formatDate(request.date, { weekday: "short", day: "2-digit", month: "short" })}</TableCell><TableCell>{request.room}</TableCell><TableCell>{request.start}–{request.end}</TableCell><TableCell><b>{request.name}</b><small className="cell-muted">{request.group}</small></TableCell><TableCell><StatusBadge status={request.status} /></TableCell>{showAction && <TableCell><Button size="sm" variant="outline" onClick={event => { event.stopPropagation(); setSelected(request); setDialog("review"); }}>Buka</Button></TableCell>}</TableRow>) : <TableRow><TableCell colSpan={showAction ? 6 : 5} className="empty-cell">Belum ada reservasi.</TableCell></TableRow>}</TableBody></Table></div>;
  }

  function homePage() {
    return <>
      <section className="home-hero">
        <div className="hero-copy">
          <p className="hero-eyebrow">Reservasi ruang gereja</p>
          <h1>Temukan ruang untuk kegiatan Anda</h1>
          <p className="hero-description">Pilih ruangan, tentukan jadwal, lalu kirim permintaan reservasi. Tidak perlu membuat akun.</p>
          <div className="hero-actions"><Button className="hero-primary" onClick={() => navigate("rooms")}>Pesan ruangan <ArrowRight /></Button><Button className="hero-secondary" variant="link" onClick={() => navigate("track")}>Sudah punya kode? Lacak reservasi <ArrowUpRight /></Button></div>
          <div className="hero-assurance"><Check /> Tanpa akun · Konfirmasi langsung dari kantor gereja</div>
        </div>
        <div className="hero-image-wrap"><Image src="/assets/hero.png" alt="Gereja Paroki St. Yohanes Rasul" fill priority sizes="(max-width: 700px) 100vw, 48vw" className="hero-photo" /></div>
      </section>
      <div className="public-content home-sections">
<section className="process-section">
          <div className="process-heading"><p className="eyebrow">Mudah dan praktis</p><h2>Reservasi dalam empat langkah</h2><p className="section-description">Ajukan permintaan tanpa membuat akun. Kami akan memberi kabar setelah jadwal ditinjau.</p></div>
          <div className="step-grid">{publicSteps.map((step, index) => <div className="step-item" key={step}><span className="step-number">0{index + 1}</span>{index === 3 ? <button type="button" className="process-track-link" onClick={() => navigate("track")}>Lacak reservasi <ArrowUpRight aria-hidden="true" /></button> : <b>{step}</b>}<p>{["Pilih tanggal, lalu lihat jam yang tersedia.", "Isi detail acara dan kontak Anda. Tidak perlu akun.", "Kantor gereja akan memeriksa permintaan Anda.", "Masukkan kode reservasi untuk melihat status dan perkembangan terbaru."][index]}</p></div>)}</div>
        </section>
        <section className="contact-layout">
          <div className="contact-copy"><p className="eyebrow">Sekretariat paroki</p><h2>Perlu bantuan memilih ruangan?</h2><p className="contact-intro">Hubungi kami untuk memastikan ruang dan fasilitas yang tepat untuk acara Anda.</p><dl className="contact-info"><div><dt>Alamat</dt><dd>{settings.address}</dd></div><div><dt>Jam kantor</dt><dd>Senin sampai Kamis, 09.00–16.00</dd></div><div><dt>Email & telepon</dt><dd>{settings.email}<br />{settings.phone}</dd></div></dl><a className="contact-action" href={`mailto:${settings.email}`}>Hubungi lewat email <ArrowUpRight /></a></div>
          <Image src="/assets/church-entrance.png" alt="Pintu masuk gereja" width={640} height={440} className="contact-photo" />
        </section>
      </div>
    </>;
  }
  function roomsPage() {
    const capacityOptions = ["Semua", "≤ 30 orang", "31–80 orang", "> 80 orang"];
    const visibleRooms = rooms.filter(room => {
      const query = roomSearch.trim().toLocaleLowerCase("id-ID");
      const matchesSearch = !query || `${room.name} ${room.location} ${room.features.join(" ")}`.toLocaleLowerCase("id-ID").includes(query);
      const matchesCapacity = roomCapacityFilter === "Semua" || (roomCapacityFilter === "≤ 30 orang" ? room.capacity <= 30 : roomCapacityFilter === "31–80 orang" ? room.capacity > 30 && room.capacity <= 80 : room.capacity > 80);
      return matchesSearch && matchesCapacity;
    });
    return <div className="page-wrap room-explorer">
      <button className="room-explorer-breadcrumb" onClick={() => navigate("home")}><ArrowLeft /> Beranda <span>/</span> <b>Jelajahi ruangan</b></button>
      <section className="room-explorer-intro">
        <div className="room-explorer-copy"><p className="eyebrow">Ruang untuk kebersamaan</p><h1>Temukan ruang yang tepat untuk kegiatan Anda</h1><p>Pilih ruang berdasarkan kapasitas, fasilitas, dan lokasi. Setelah menemukan yang sesuai, lanjutkan untuk melihat jadwal.</p></div>
      </section>
      <section className="room-catalog-section" aria-label="Daftar ruangan">
        <div className="room-catalog-toolbar"><div className="room-catalog-heading"><h2>Jelajahi semua ruang</h2><p>Gunakan pencarian atau kapasitas untuk mempersempit pilihan.</p></div><label className="room-catalog-search"><Search aria-hidden="true" /><span className="sr-only">Cari nama, lokasi, atau fasilitas ruangan</span><Input value={roomSearch} onChange={event => setRoomSearch(event.target.value)} placeholder="Cari ruang atau fasilitas..." /></label></div>
        <div className="room-catalog-filters" role="group" aria-label="Filter kapasitas">{capacityOptions.map(option => <Button key={option} type="button" variant={roomCapacityFilter === option ? "default" : "outline"} size="sm" aria-pressed={roomCapacityFilter === option} onClick={() => setRoomCapacityFilter(option)}>{option}</Button>)}</div>
        <div className="room-catalog-result"><b>{visibleRooms.length} ruangan</b><span>{roomSearch || roomCapacityFilter !== "Semua" ? "sesuai pilihan Anda" : "tersedia untuk dipilih"}</span></div>
        {visibleRooms.length ? <div className="room-catalog-grid">{visibleRooms.map((room, index) => <button type="button" className="room-catalog-card" key={room.id} onClick={() => { setActiveRoomId(room.id); setPage("room"); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-label={`Lihat detail ${room.name}`}>
          <span className="room-catalog-photo"><Image src={roomImage(room)} alt="" fill sizes="(max-width: 700px) 100vw, (max-width: 1050px) 50vw, 33vw" unoptimized={room.image.startsWith("data:")} /><span className="room-catalog-number">Ruang {String(index + 1).padStart(2, "0")}</span><span className="room-capacity-pill"><Users /> {room.capacity} orang</span></span>
          <span className="room-catalog-content"><span className="room-catalog-name">{room.name}<ArrowUpRight /></span><span className="room-catalog-location"><MapPin /> {room.location}</span><span className="room-catalog-features">{room.features.filter(feature => !/^\d+\s*orang$/i.test(feature)).slice(0, 3).map(feature => <span key={feature}>{feature}</span>)}</span><span className="room-catalog-cta">Lihat detail ruang <ArrowRight /></span></span>
        </button>)}</div> : <div className="room-catalog-empty">{rooms.length === 0 ? <><span><DoorOpen /></span><h3>Belum ada ruangan tersedia</h3><p>Informasi ruangan akan ditampilkan setelah admin menambahkannya.</p></> : <><span><Search /></span><h3>Ruangan tidak ditemukan</h3><p>Coba kata kunci atau filter kapasitas yang berbeda.</p><Button variant="outline" onClick={() => { setRoomSearch(""); setRoomCapacityFilter("Semua"); }}>Hapus filter</Button></>}</div>}
      </section>
    </div>;
  }
  function roomPage() {
    if (!activeRoom) return <div className="page-wrap"><PageHeading title="Belum ada ruangan" description="Belum ada data ruangan yang dapat dipilih." /><Button variant="outline" onClick={() => setPage("rooms")}>Kembali</Button></div>;
    return <div className="page-wrap room-detail-page">
      <button className="room-explorer-breadcrumb" onClick={() => navigate("rooms")}><ArrowLeft /> Semua ruangan <span>/</span> <b>{activeRoom.name}</b></button>
      <section className="room-detail-hero">
        <Image src={roomImage(activeRoom)} alt={activeRoom.name} fill priority sizes="(max-width: 700px) 100vw, 1280px" unoptimized={activeRoom.image.startsWith("data:")} />
        <div className="room-detail-hero-shade" />
        <div className="room-detail-hero-copy"><span className="room-detail-kicker"><DoorOpen /> Ruang pertemuan</span><h1>{activeRoom.name}</h1><p><MapPin /> {activeRoom.location}</p></div>
        <span className="room-detail-capacity"><Users /> Kapasitas {activeRoom.capacity} orang</span>
      </section>
      <div className="room-detail-layout">
        <Card className="room-detail-info">
          <CardHeader><p className="eyebrow">{activeRoom.eyebrow || "TENTANG RUANGAN"}</p><CardTitle>{activeRoom.headline || "Ruang untuk berkegiatan dengan nyaman"}</CardTitle><CardDescription>{activeRoom.summary || `Informasi dan fasilitas yang tersedia di ${activeRoom.name}.`}</CardDescription></CardHeader>
          <CardContent><p className="room-detail-description">{activeRoom.description || "Ruangan ini dapat digunakan untuk pertemuan komunitas, rapat, dan kegiatan pelayanan gereja. Silakan periksa kapasitas serta fasilitas yang tersedia agar kegiatan dapat dipersiapkan dengan baik."}</p><Separator /><div className="room-detail-amenities-heading"><div><h2>Fasilitas ruangan</h2><p>Fasilitas yang dapat digunakan selama kegiatan.</p></div><span>{activeRoom.features.filter(feature => !/^\d+\s*orang$/i.test(feature)).length} tersedia</span></div><div className="room-detail-amenities">{activeRoom.features.filter(feature => !/^\d+\s*orang$/i.test(feature)).map(feature => <div className="room-detail-amenity" key={feature}><span><Check /></span><b>{feature}</b></div>)}</div></CardContent>
        </Card>
        <Card className="room-detail-booking">
          <CardHeader><span className="room-detail-availability"><i /> Dapat diajukan</span><CardTitle>Rencanakan kegiatan Anda</CardTitle><CardDescription>Pilih tanggal untuk memeriksa jadwal dan mengajukan penggunaan ruang.</CardDescription></CardHeader>
          <CardContent><div className="room-detail-fact"><span><Users /> Kapasitas</span><b>{activeRoom.capacity} orang</b></div><div className="room-detail-fact"><span><MapPin /> Lokasi</span><b>{activeRoom.location}</b></div><Button className="full-width room-detail-book-button" onClick={() => setPage("schedule")}>Pilih tanggal & waktu <ArrowRight /></Button><small className="room-detail-note"><Check /> Tidak perlu membuat akun untuk mengajukan reservasi.</small></CardContent>
        </Card>
      </div>
    </div>;
  }
  function schedulePage() {
    if (!activeRoom) return <div className="page-wrap"><PageHeading title="Belum ada ruangan" description="Tambahkan ruangan sebelum memilih jadwal." /><Button variant="outline" onClick={() => setPage("rooms")}>Kembali</Button></div>;
    return <div className="page-wrap"><PageHeading eyebrow="Langkah 1 dari 2" title="Pilih tanggal dan waktu" description={`Pilih tanggal acara untuk melihat slot yang tersedia di ${activeRoom.name}.`} /><div className="progress-track"><i /><i /><i /></div><div className="schedule-layout">{renderCalendar()}<Card><CardHeader><CardTitle>Jam tersedia</CardTitle><CardDescription>{formatDate(date)}</CardDescription></CardHeader><CardContent className="time-list">{times.map(time => { const busy = ["11:00", "13:00"].includes(time); const end = `${String(Number(time.slice(0, 2)) + 2).padStart(2, "0")}:00`; return <button disabled={busy} key={time} className={`time-slot ${slot === time ? "selected" : ""}`} onClick={() => setSlot(time)}><span>{time} – {end}</span><small>{busy ? "Sudah dipesan" : slot === time ? "Dipilih" : "Tersedia"}</small></button>; })}</CardContent></Card></div><div className="form-actions"><Button variant="outline" onClick={() => setPage("room")}>Kembali</Button><Button onClick={() => setPage("details")}>Lanjutkan <ArrowRight /></Button></div></div>;
  }
  function detailsPage() {
    if (!activeRoom) return <div className="page-wrap"><PageHeading title="Belum ada ruangan" description="Tambahkan ruangan sebelum mengirim reservasi." /><Button variant="outline" onClick={() => setPage("rooms")}>Kembali</Button></div>;
    return <div className="page-wrap"><PageHeading eyebrow="Langkah 2 dari 2" title="Detail acara" description="Ceritakan tentang acara Anda dan bagaimana kantor gereja dapat menghubungi Anda." /><div className="progress-track"><i /><i /><i /></div><div className="form-detail-layout"><Card><CardHeader><CardTitle>Informasi pemohon</CardTitle><CardDescription>Kolom bertanda * wajib diisi.</CardDescription></CardHeader><CardContent><form className="form-grid" onSubmit={submitBooking}><div className="field"><Label htmlFor="name">Nama lengkap *</Label><Input id="name" name="name" required placeholder="Nama pemohon" /></div><div className="field"><Label htmlFor="email">Email *</Label><Input id="email" name="email" type="email" required placeholder="nama@email.com" /></div><div className="field"><Label htmlFor="phone">Nomor telepon *</Label><Input id="phone" name="phone" required placeholder="08xx xxxx xxxx" /></div><div className="field"><Label htmlFor="group">Komunitas / kelompok</Label><Input id="group" name="group" placeholder="Contoh: Paduan Suara Gereja" /></div><div className="field full"><Label htmlFor="purpose">Nama kegiatan *</Label><Input id="purpose" name="purpose" required placeholder="Contoh: Latihan paduan suara" /></div><div className="field"><Label htmlFor="attendees">Perkiraan peserta *</Label><Input id="attendees" name="attendees" type="number" min="1" max={activeRoom.capacity} required placeholder="Jumlah peserta" /><small>Kapasitas maksimum {activeRoom.capacity} orang</small></div><div className="field"><Label htmlFor="equipment">Peralatan tambahan</Label><Select name="equipment" defaultValue="Tidak ada"><SelectTrigger id="equipment"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Tidak ada">Tidak ada</SelectItem><SelectItem value="Proyektor">Proyektor</SelectItem><SelectItem value="Susunan kursi khusus">Susunan kursi khusus</SelectItem><SelectItem value="Peralatan audio">Peralatan audio</SelectItem></SelectContent></Select></div><div className="field full"><Label htmlFor="notes">Catatan untuk petugas</Label><Textarea id="notes" name="notes" rows={3} placeholder="Kebutuhan akses atau persiapan lain (opsional)" /></div><label className="consent full"><Checkbox required name="agree" /><span>Saya menyetujui tata tertib penggunaan ruangan dan memahami ruangan belum dipesan sampai permintaan disetujui.</span></label>{bookingError && <p className="inline-error full">{bookingError}</p>}<div className="form-actions full"><Button type="button" variant="outline" onClick={() => setPage("schedule")}>Kembali ke jadwal</Button><Button type="submit">Kirim permintaan <ArrowRight /></Button></div></form></CardContent></Card><Card><CardHeader><CardTitle>Ringkasan permintaan</CardTitle></CardHeader><CardContent><Image className="summary-photo" src={roomImage(activeRoom)} alt={activeRoom.name} width={500} height={150} unoptimized={activeRoom.image.startsWith("data:")} /><div className="summary-list"><div><span>Ruangan</span><b>{activeRoom.name}</b></div><div><span>Tanggal</span><b>{formatDate(date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</b></div><div><span>Waktu</span><b>{slot} – {String(Number(slot.slice(0, 2)) + 2).padStart(2, "0")}:00</b></div><div><span>Status</span><b>Menunggu tinjauan</b></div></div><p className="muted">Kantor gereja akan menghubungi Anda lewat email setelah permintaan ditinjau.</p></CardContent></Card></div></div>;
  }
  function submittedPage() {
    return <div className="page-wrap narrow-wrap"><Card className="submitted-card"><span className="success-mark"><Check /></span><p className="eyebrow">Permintaan terkirim</p><h1>Terima kasih, {selected?.name}</h1><p className="muted">Permintaan ruangan Anda sudah diterima. Ruangan belum dipesan sampai kantor gereja menyetujui permintaan.</p><div className="status-notice"><b>Status: Dalam tinjauan</b><small>Nomor referensi {selected?.id}</small></div><div className="submitted-summary"><div><span>Kode pelacakan pribadi</span><b>{selected?.tracking}</b></div><div><span>Email pemesan</span><b>{selected?.email}</b></div><div><span>Ruangan dan jadwal</span><b>{selected?.room} · {selected && formatDate(selected.date, { day: "numeric", month: "short" })} · {selected?.start}–{selected?.end}</b></div></div><div className="button-row centered"><Button onClick={() => selected && setPage("status")}>Lihat status reservasi <ArrowRight /></Button><Button variant="outline" onClick={() => { if (selected) navigator.clipboard?.writeText(selected.tracking); setToast("Kode pelacakan disalin."); }}><Copy /> Salin kode pelacakan</Button></div><p className="muted">Anda dapat melacak permintaan kapan saja dengan kode ini dan email pemesan.</p></Card></div>;
  }
  function trackPage() {
    return <div className="page-wrap"><PageHeading title="Lacak reservasi" description="Masukkan kode pelacakan dan email pemesan untuk melihat status reservasi langsung di sini, tanpa masuk atau membuka email." /><div className="track-layout"><Card><CardHeader><CardTitle>Cari reservasi Anda</CardTitle><CardDescription>Gunakan kode yang tampil setelah permintaan dikirim.</CardDescription></CardHeader><CardContent><form onSubmit={lookup} className="stack-form">{trackError && <div className="form-alert">{trackError}</div>}<div className="field"><Label htmlFor="tracking-code">Kode pelacakan</Label><Input id="tracking-code" value={trackCode} onChange={e => setTrackCode(e.target.value)} placeholder="Masukkan kode pelacakan" required /></div><div className="field"><Label htmlFor="tracking-email">Email pemesan</Label><Input id="tracking-email" type="email" value={trackEmail} onChange={e => setTrackEmail(e.target.value)} placeholder="Masukkan email yang digunakan saat mengajukan" required /></div><Button type="submit">Lihat status reservasi</Button><p className="helper-text">Gunakan kode pelacakan yang tampil setelah permintaan dikirim, bukan nomor referensi reservasi.</p></form></CardContent></Card><Card><CardHeader><CardTitle>Butuh bantuan?</CardTitle></CardHeader><CardContent><div className="phone-copy"><b>{settings.phone}</b><Button size="sm" variant="outline" onClick={() => { navigator.clipboard?.writeText(settings.phone); setToast("Nomor telepon disalin."); }}><Copy /> Salin</Button></div><Button variant="outline" className="full-width" onClick={() => window.open("https://wa.me/622745550142", "_blank", "noopener")}>Hubungi lewat WhatsApp</Button><p className="helper-text">Petugas membalas pada jam layanan.<br />Senin – Jumat, 09.00–16.00</p></CardContent></Card></div></div>;
  }
  function statusPage() {
    if (!selected) return <div className="page-wrap"><PageHeading title="Status reservasi" description="Cari kode pelacakan dan email pemesan untuk melihat permintaan." /><Button onClick={() => setPage("track")}>Lacak reservasi</Button></div>;
    const room = rooms.find(item => item.name === selected.room) ?? { id: "", name: selected.room, capacity: 0, location: "Informasi ruangan tidak tersedia.", image: "church-entrance.png", features: [] };
    return <div className="page-wrap status-wrap"><PageHeading title="Status reservasi" description="Ringkasan permintaan ruangan dan status terkininya." /><p className="reference-line">Nomor referensi <b>{selected.id}</b></p><Card className="status-card"><div className={`status-heading ${selected.status === "Disetujui" ? "approved" : selected.status === "Ditolak" ? "rejected" : ""}`}><b>{selected.status === "Disetujui" ? "Permintaan disetujui" : selected.status === "Ditolak" ? "Permintaan belum dapat disetujui" : "Permintaan sedang dalam tinjauan"}</b><span>Dikirim {selected.submitted}</span></div><CardContent className="status-content"><div><h2>{selected.room}</h2><p className="muted"><MapPin /> {room.location}</p><Separator /><div className="summary-list"><div><span>Tanggal</span><b>{formatDate(selected.date)}</b></div><div><span>Waktu</span><b>{selected.start} – {selected.end}</b></div><div><span>Peserta</span><b>{selected.attendees} orang</b></div></div></div><Image src={roomImage(room)} alt={selected.room} width={232} height={150} className="status-photo" unoptimized={room.image.startsWith("data:")} /></CardContent></Card><Card className="next-card"><CardHeader><CardTitle>{selected.status === "Disetujui" ? "Petunjuk kedatangan" : selected.status === "Ditolak" ? "Pilihan selanjutnya" : "Apa selanjutnya?"}</CardTitle></CardHeader><CardContent><p>{selected.status === "Disetujui" ? "Silakan hubungi petugas kantor gereja untuk mengambil kunci dan membuka ruangan sebelum acara dimulai." : selected.status === "Ditolak" ? "Jadwal yang diminta tidak tersedia. Anda dapat memilih waktu lain atau menghubungi kantor gereja." : "Kantor gereja akan meninjau permintaan dalam 1 hari kerja. Ruangan belum dipesan sampai permintaan disetujui."}</p><p className="muted">Untuk memeriksa pembaruan nanti, lacak kembali dengan kode pelacakan dan email pemesan.</p></CardContent></Card><Button variant="outline" onClick={() => setPage("track")}>Lacak reservasi lain</Button></div>;
  }
  function loginPage() {
    return <div className="page-wrap login-wrap"><PageHeading eyebrow="Portal petugas" title="Masuk staf" description="Kelola permintaan, jadwal ruangan, dan informasi gereja." /><Card><CardHeader><CardTitle>Akses kantor gereja</CardTitle><CardDescription>Masuk menggunakan akun administrator yang diundang.</CardDescription></CardHeader><CardContent><form className="stack-form" onSubmit={handleAdminLogin}><div className="field"><Label htmlFor="staff-email">Email</Label><Input id="staff-email" name="email" type="email" autoComplete="username" value={adminEmail} onChange={event => setAdminEmail(event.target.value)} required /></div><div className="field"><Label htmlFor="staff-password">Kata sandi</Label><Input id="staff-password" name="password" type="password" autoComplete="current-password" value={adminPassword} onChange={event => setAdminPassword(event.target.value)} required /></div>{loginError && <p className="inline-error" role="alert">{loginError}</p>}{recoverySent && <p className="helper-text" role="status">Jika email tersebut terdaftar, tautan untuk membuat kata sandi baru akan dikirim.</p>}<Button type="submit" className="full-width" disabled={loginBusy || authLoading}>{loginBusy ? "Memverifikasi..." : authLoading ? "Memeriksa sesi..." : "Masuk ke dashboard"}</Button><Button type="button" variant="ghost" className="full-width" onClick={handlePasswordResetRequest} disabled={loginBusy || authLoading}>Lupa kata sandi?</Button></form></CardContent></Card></div>;
  }
  function passwordRecoveryPage() {
    return <div className="page-wrap login-wrap"><PageHeading eyebrow="Akses admin" title="Buat kata sandi baru" description="Pilih kata sandi baru untuk akun administrator Anda." /><Card><CardHeader><CardTitle>Perbarui kata sandi</CardTitle><CardDescription>Gunakan minimal 8 karakter. Setelah disimpan, Anda akan masuk ke panel admin.</CardDescription></CardHeader><CardContent><form className="stack-form" onSubmit={handlePasswordUpdate}><div className="field"><Label htmlFor="new-admin-password">Kata sandi baru</Label><Input id="new-admin-password" type="password" autoComplete="new-password" minLength={8} value={newPassword} onChange={event => setNewPassword(event.target.value)} required /></div><div className="field"><Label htmlFor="confirm-admin-password">Ulangi kata sandi baru</Label><Input id="confirm-admin-password" type="password" autoComplete="new-password" minLength={8} value={confirmNewPassword} onChange={event => setConfirmNewPassword(event.target.value)} required /></div>{passwordUpdateError && <p className="inline-error" role="alert">{passwordUpdateError}</p>}<Button type="submit" className="full-width" disabled={passwordUpdateBusy}>{passwordUpdateBusy ? "Menyimpan..." : "Simpan kata sandi baru"}</Button></form></CardContent></Card></div>;
  }

  function dashboardView() {
    const pending = requests.filter(request => request.status === "Dalam tinjauan").length;
    const monthKey = new Date().toISOString().slice(0, 7);
    const approvedThisMonth = requests.filter(request => request.status === "Disetujui" && request.date.startsWith(monthKey)).length;
    const todayRequests = requests.filter(request => request.date === date);
    const times = ["09:00", "11:00", "13:00", "15:00", "17:00"];
    const kpis = [
      { label: "Total ruang", value: rooms.length, hint: "Fasilitas gereja", icon: DoorOpen },
      { label: "Reservasi bulan ini", value: requests.length, hint: "Semua permintaan", icon: CalendarDays },
      { label: "Menunggu tinjauan", value: pending, hint: "Perlu ditindaklanjuti", icon: Clock3 },
      { label: "Persetujuan bulan ini", value: approvedThisMonth, hint: "Jadwal disetujui", icon: Check },
    ];
    return <>
      <div className="kpi-grid">{kpis.map(({ label, value, hint, icon: Icon }, index) => <Card className={`kpi-card kpi-card-${index + 1}`} key={label}><CardContent className="kpi"><span className="kpi-icon"><Icon /></span><div className="kpi-copy"><small>{label}</small><b>{value}</b><span>{hint}</span></div><span className="kpi-accent" aria-hidden="true" /></CardContent></Card>)}</div>
      <div className="admin-grid">
        <Card className="admin-panel">
          <CardHeader><CardTitle>Ketersediaan ruang</CardTitle><CardDescription>{todayRequests.length} reservasi · {formatDate(date, { weekday: "long", day: "numeric", month: "long" })}</CardDescription></CardHeader>
          <CardContent>
            <div className="table-scroll"><Table><TableHeader><TableRow><TableHead>Ruangan</TableHead>{times.map(time => <TableHead key={time}>{time}</TableHead>)}</TableRow></TableHeader>
              <TableBody>{rooms.length ? rooms.map(room => <TableRow key={room.id}><TableCell><b>{room.name}</b><small className="cell-muted">{room.capacity} orang</small></TableCell>{times.map(time => { const request = todayRequests.find(item => item.room === room.name && item.start === time); return <TableCell key={time}>{request && <Badge className={request.status === "Dalam tinjauan" ? "status-badge pending" : ""}>{request.purpose}</Badge>}</TableCell>; })}</TableRow>) : <TableRow><TableCell colSpan={times.length + 1} className="empty-cell">Belum ada ruangan.</TableCell></TableRow>}</TableBody>
            </Table></div>
            <div className="legend"><Badge>Disetujui</Badge><Badge className="status-badge pending">Menunggu</Badge><Button variant="link" onClick={() => setAdminSection("Kalender")}>Buka kalender <ArrowRight /></Button></div>
          </CardContent>
        </Card>
        <Card className="admin-panel">
          <CardHeader><CardTitle>Mendatang</CardTitle><CardDescription>Reservasi berikutnya</CardDescription></CardHeader>
          <CardContent className="upcoming-list">{requests.length ? requests.slice(0, 5).map(request => <button className="upcoming-item" key={request.id} onClick={() => { setSelected(request); setDialog("review"); }}><b>{formatDate(request.date, { weekday: "short", day: "2-digit", month: "short" })}</b><span>{request.purpose}<small>{request.room}</small></span><StatusBadge status={request.status} /></button>) : <p className="empty-cell">Belum ada reservasi mendatang.</p>}<Button variant="link" onClick={() => setAdminSection("Reservasi")}>Lihat semua reservasi <ArrowRight /></Button></CardContent>
        </Card>
        <Card className="admin-panel wide-panel"><CardHeader><CardTitle>Reservasi terbaru</CardTitle><CardDescription>Ditambahkan dalam 3 hari terakhir</CardDescription></CardHeader><CardContent>{requestTable(requests.slice(0, 4), true)}</CardContent></Card>
      </div>
    </>;
  }
  function adminCalendar() {
    const label = new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date(2026, month, 1));
    const monthKey = `2026-${String(month + 1).padStart(2, "0")}`;
    const monthRequests = requests.filter(request => request.date.startsWith(monthKey));
    const firstWeekday = new Date(2026, month, 1).getDay();
    const daysInMonth = new Date(2026, month + 1, 0).getDate();
    const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
    const selectedDayRequests = requests.filter(request => request.date === date).sort((a, b) => a.start.localeCompare(b.start));
    const calendarCells = Array.from({ length: cellCount }, (_, index) => {
      const day = index - firstWeekday + 1;
      if (day < 1 || day > daysInMonth) return <div className="admin-day admin-day-empty" key={`blank-${index}`} aria-hidden="true" />;
      const iso = `${monthKey}-${String(day).padStart(2, "0")}`;
      const dayRequests = requests.filter(request => request.date === iso).sort((a, b) => a.start.localeCompare(b.start));
      return <div className={`admin-day ${date === iso ? "is-selected" : ""}`} key={iso}>
        <button type="button" className="admin-day-number" aria-label={`Lihat jadwal ${formatDate(iso)}`} aria-pressed={date === iso} onClick={() => { setDate(iso); setCalendarMode("Hari"); }}><span>{day}</span>{dayRequests.length > 0 && <i aria-label={`${dayRequests.length} reservasi`} />}</button>
        <div className="admin-day-events">{dayRequests.slice(0, 2).map(request => <button type="button" className={`event-pill ${request.status === "Dalam tinjauan" ? "is-pending" : request.status === "Ditolak" ? "is-rejected" : ""}`} aria-label={`${request.start}, ${request.room}, ${request.status}`} key={request.id} onClick={() => { setSelected(request); setDialog("review"); }}><b>{request.start}</b><span>{request.room}</span></button>)}{dayRequests.length > 2 && <span className="calendar-more-events">+{dayRequests.length - 2} lainnya</span>}</div>
      </div>;
    });
    return <Card className="admin-panel admin-calendar-panel">
      <CardHeader className="calendar-admin-heading"><div><CardTitle>Kalender ruangan</CardTitle><CardDescription>Lihat jadwal dan buka reservasi untuk detail.</CardDescription></div><div className="calendar-view-toggle" role="group" aria-label="Tampilan kalender"><Button size="sm" variant={calendarMode === "Bulan" ? "default" : "outline"} aria-pressed={calendarMode === "Bulan"} onClick={() => setCalendarMode("Bulan")}>Bulan</Button><Button size="sm" variant={calendarMode === "Hari" ? "default" : "outline"} aria-pressed={calendarMode === "Hari"} onClick={() => setCalendarMode("Hari")}>Hari</Button></div></CardHeader>
      <CardContent className="calendar-admin-content">
        <div className="calendar-summary-strip"><div><span>Total jadwal bulan ini</span><b>{monthRequests.length}</b></div><div><span>Menunggu tinjauan</span><b>{monthRequests.filter(request => request.status === "Dalam tinjauan").length}</b></div><div><span>Disetujui</span><b>{monthRequests.filter(request => request.status === "Disetujui").length}</b></div></div>
        {calendarMode === "Bulan" ? <div className="admin-calendar-wrap"><div className="calendar-month-toolbar"><div className="calendar-month-switcher"><Button size="icon" variant="outline" aria-label="Bulan sebelumnya" disabled={month === 0} onClick={() => setMonth(Math.max(0, month - 1))}><ChevronLeft /></Button><h2>{label}</h2><Button size="icon" variant="outline" aria-label="Bulan berikutnya" disabled={month === 11} onClick={() => setMonth(Math.min(11, month + 1))}><ChevronRight /></Button></div><div className="calendar-legend"><span><i className="legend-approved" /> Disetujui</span><span><i className="legend-pending" /> Dalam tinjauan</span></div></div><div className="admin-calendar"><div className="calendar-week-row">{["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"].map(day => <span key={day}>{day}</span>)}</div><div className="admin-calendar-grid">{calendarCells}</div></div></div> : <div className="calendar-day-agenda"><div className="calendar-agenda-heading"><div><span>Jadwal pada</span><h2>{formatDate(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h2></div><span className="agenda-count">{selectedDayRequests.length} reservasi</span></div>{selectedDayRequests.length ? <div className="agenda-list">{selectedDayRequests.map(request => <button type="button" className="agenda-item" key={request.id} onClick={() => { setSelected(request); setDialog("review"); }}><span className="agenda-time">{request.start}<small>{request.end}</small></span><span className="agenda-item-copy"><b>{request.purpose}</b><small>{request.room} · {request.name}</small></span><StatusBadge status={request.status} /><ChevronRight className="agenda-chevron" /></button>)}</div> : <div className="calendar-agenda-empty"><span><CalendarDays /></span><b>Belum ada reservasi pada tanggal ini</b><small>Pilih tanggal lain dari tampilan bulan.</small><Button variant="outline" size="sm" onClick={() => setCalendarMode("Bulan")}>Kembali ke kalender bulan</Button></div>}</div>}
      </CardContent>
    </Card>;
  }
  function reservationView() {
    return <Card className="admin-panel"><CardHeader className="reservation-tools"><div><CardTitle>Daftar reservasi</CardTitle><CardDescription>Cari, saring, dan tinjau permintaan reservasi.</CardDescription></div></CardHeader><CardContent><div className="filter-row"><div className="search-wrap"><Search className="size-4" aria-hidden="true" /><Input value={adminSearch} onChange={event => setAdminSearch(event.target.value)} placeholder="Cari nama, ruang, atau kode reservasi" /></div><Tabs value={adminFilter} onValueChange={setAdminFilter}><TabsList className="reservation-tabs">{["Semua", "Dalam tinjauan", "Disetujui", "Ditolak"].map(filter => <TabsTrigger className="reservation-tab-trigger" value={filter} key={filter}>{filter}</TabsTrigger>)}</TabsList><TabsContent value={adminFilter}>{requestTable(filteredRequests)}</TabsContent></Tabs></div></CardContent></Card>;
  }
  function roomsView() {
    return <>
      <div className="admin-page-tools"><div><h2>Ruangan gereja</h2><p className="muted">Kapasitas, lokasi, dan informasi akses</p></div><Button onClick={() => { setDraftRoom(null); setRoomImageUpload(null); setRoomImageError(""); setDialog("room"); }}><Plus /> Tambah ruangan</Button></div>
      {rooms.length ? <div className="admin-room-grid">{rooms.map(room => <Card key={room.id} className="admin-room-card"><Image src={roomImage(room)} alt={room.name} width={430} height={160} unoptimized={room.image.startsWith("data:")} /><CardHeader><CardTitle>{room.name}</CardTitle><CardDescription>{room.capacity} orang · {room.location}</CardDescription></CardHeader><CardContent><div className="chip-row">{room.features.map(feature => <Badge key={feature} variant="secondary">{feature}</Badge>)}</div><Button variant="outline" size="sm" onClick={() => { setDraftRoom(room); setRoomImageUpload(null); setRoomImageError(""); setDialog("room"); }}>Edit ruangan</Button></CardContent></Card>)}</div> : <div className="room-catalog-empty"><span><DoorOpen /></span><h3>Belum ada ruangan</h3><p>Tambahkan data ruangan untuk menampilkannya di halaman publik.</p></div>}
    </>;
  }
  function peopleView() {
    const people = [...new Map(requests.map(request => [request.email, request])).values()];
    return <Card className="admin-panel"><CardHeader><CardTitle>Daftar pemohon</CardTitle><CardDescription>Riwayat permintaan yang pernah diajukan</CardDescription></CardHeader><CardContent>{requestTable(people.map(person => ({ ...person, purpose: `${requests.filter(request => request.email === person.email).length} permintaan` })), true)}</CardContent></Card>;
  }
  function settingsView() {
    return <div className="settings-stack">
      <Card className="admin-panel settings-panel"><CardHeader><CardTitle>Informasi gereja</CardTitle><CardDescription>Detail ini ditampilkan pada halaman publik.</CardDescription></CardHeader><CardContent><form className="form-grid" onSubmit={event => { event.preventDefault(); localStorage.setItem("church-settings", JSON.stringify(settings)); setToast("Pengaturan berhasil disimpan."); }}><div className="field"><Label>Nama gereja</Label><Input value={settings.church} onChange={event => setSettings({ ...settings, church: event.target.value })} /></div><div className="field"><Label>Email kantor</Label><Input type="email" value={settings.email} onChange={event => setSettings({ ...settings, email: event.target.value })} /></div><div className="field full"><Label>Alamat</Label><Input value={settings.address} onChange={event => setSettings({ ...settings, address: event.target.value })} /></div><div className="field"><Label>Jam layanan</Label><Input value={settings.hours} onChange={event => setSettings({ ...settings, hours: event.target.value })} /></div><div className="field"><Label>Nomor WhatsApp</Label><Input value={settings.phone} onChange={event => setSettings({ ...settings, phone: event.target.value })} /></div><Separator className="full" /><div className="field"><Label>Minimal hari pengajuan</Label><Input type="number" defaultValue="3" /></div><div className="field"><Label>Jam akhir pemakaian</Label><Input type="time" defaultValue="20:00" /></div><div className="field full"><Label>Catatan untuk pemohon</Label><Textarea defaultValue="Ruangan belum dipesan sampai permintaan disetujui kantor gereja." /></div><div className="full"><Button type="submit">Simpan pengaturan</Button></div></form></CardContent></Card>
      <Card className="admin-panel admin-accounts-panel">
        <CardHeader className="admin-accounts-header"><div><CardTitle>Akun administrator</CardTitle><CardDescription>Undang admin, perbarui data akun, atau hapus akses yang sudah tidak diperlukan.</CardDescription></div><Button onClick={() => openAdminAccount()}><Plus /> Tambah admin</Button></CardHeader>
        <CardContent>
          {adminAccountsError && <p className="form-alert" role="alert">{adminAccountsError}</p>}
          {adminAccountsLoading ? <p className="empty-cell">Memuat akun administrator...</p> : adminAccounts.length ? <div className="admin-account-list">{adminAccounts.map(account => <div className="admin-account-row" key={account.id}>
            <div className="admin-account-avatar">{(account.display_name?.[0] ?? account.email?.[0] ?? "A").toUpperCase()}</div>
            <div className="admin-account-copy"><b>{account.display_name}</b><span>{account.email ?? "Email belum tersedia"}</span></div>
            <Badge variant={account.is_active ? "default" : "outline"}>{account.is_active ? "Aktif" : "Nonaktif"}</Badge>
            <div className="admin-account-actions"><Button type="button" variant="outline" size="sm" disabled={adminAccountsBusy} onClick={() => openAdminAccount(account)}>Edit</Button><Button type="button" variant="destructive" size="sm" disabled={adminAccountsBusy || account.id === adminUser?.id} onClick={() => void deleteAdminAccount(account)}>Hapus</Button></div>
          </div>)}</div> : <p className="empty-cell">Belum ada akun administrator.</p>}
        </CardContent>
      </Card>
    </div>;
  }
  function adminContent() {
    if (adminSection === "Dashboard") return dashboardView(); if (adminSection === "Kalender") return adminCalendar(); if (adminSection === "Reservasi") return reservationView(); if (adminSection === "Ruang") return roomsView(); if (adminSection === "Pemohon") return peopleView(); return settingsView();
  }

  const selectedRoom = rooms.find(room => room.id === draftRoom?.id) ?? null;
  const roomImagePreview = roomImageUpload ?? (draftRoom ? roomImage(draftRoom) : "/assets/church-entrance.png");
  return <div className="app-root">
    {!admin ? <><PublicHeader page={page} navigate={navigate} /><main className="public-main">{page === "home" ? homePage() : page === "rooms" ? roomsPage() : page === "room" ? roomPage() : page === "schedule" ? schedulePage() : page === "details" ? detailsPage() : page === "submitted" ? submittedPage() : page === "track" ? trackPage() : page === "status" ? statusPage() : page === "login" ? loginPage() : page === "password-recovery" ? passwordRecoveryPage() : <div className="page-wrap"><PageHeading title="Tata tertib penggunaan ruangan" description="Panduan singkat untuk membantu kegiatan berjalan dengan baik." /><Card className="rules-card"><ol><li>Ajukan permintaan sekurang-kurangnya 3 hari sebelum kegiatan.</li><li>Ruangan baru dapat digunakan setelah permintaan disetujui oleh kantor gereja.</li><li>Jaga kebersihan, kerapian, dan ketenangan di area gereja.</li><li>Kembalikan meja, kursi, dan peralatan ke kondisi semula setelah digunakan.</li><li>Hubungi petugas kantor untuk akses ruangan dan pengambilan kunci.</li></ol></Card></div>}</main><PublicFooter navigate={navigate} settings={settings} /></> : <div className={`admin-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
      <aside className="admin-sidebar" aria-label="Menu administrasi">
        <div className="admin-brand-row"><button className="brand-button admin-brand" onClick={() => navigate("home")} aria-label="Kembali ke situs publik"><Brand /></button><Button variant="ghost" size="icon" className="sidebar-collapse-toggle" aria-label={sidebarCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"} aria-pressed={sidebarCollapsed} title={sidebarCollapsed ? "Perluas sidebar" : "Ciutkan sidebar"} onClick={() => setSidebarCollapsed(value => !value)}>{sidebarCollapsed ? <PanelLeftOpen /> : <PanelLeftClose />}</Button></div>
        <p className="sidebar-label">Kelola</p>
        <nav aria-label="Navigasi admin">{adminNav.map(({ label, icon: Icon }) => <Button key={label} variant="ghost" size="sm" aria-current={adminSection === label ? "page" : undefined} title={sidebarCollapsed ? label : undefined} className={`admin-link ${adminSection === label ? "active" : ""}`} onClick={() => setAdminSection(label)}><Icon /><span className="admin-link-label">{label}</span></Button>)}</nav>
        <div className="sidebar-bottom"><span className="admin-avatar" aria-hidden="true">{(adminUser?.email?.[0] ?? "A").toUpperCase()}</span><span className="admin-user-copy"><b>{adminUser?.email ?? "Admin Gereja"}</b><small>Administrator</small></span></div>
      </aside>
      <main className="admin-main"><header className="admin-header"><div><p className="admin-breadcrumb">Administrasi paroki <span>/</span> {adminSection}</p><h1>{adminSection}</h1><p className="admin-header-description">{({ Dashboard: "Ringkasan reservasi dan ruangan", Kalender: "Jadwal ruangan dan kegiatan", Reservasi: "Cari dan kelola semua reservasi", Ruang: "Kelola ruang dan fasilitas gereja", Pemohon: "Riwayat permintaan dari pemohon", Pengaturan: "Informasi gereja, jam kantor, dan aturan" })[adminSection]}</p></div><div className="admin-header-actions"><Button variant="outline" onClick={() => navigate("home")} aria-label="Keluar dari admin ke situs publik"><LogOut /> Keluar</Button>{adminSection !== "Reservasi" && rooms.length > 0 && <Button onClick={() => setDialog("new-booking")}><Plus /> Buat reservasi</Button>}</div></header><div className="admin-content">{adminContent()}</div></main>
    </div>}

    <Dialog open={dialog === "admin-account"} onOpenChange={open => { if (!open) { setDialog(null); setDraftAdminAccount(null); } }}><DialogContent><DialogHeader><DialogTitle>{draftAdminAccount?.id ? "Edit akun administrator" : "Tambah administrator"}</DialogTitle><DialogDescription>{draftAdminAccount?.id ? "Ubah nama, email, atau status akun administrator." : "Administrator baru akan menerima undangan email untuk membuat kata sandi."}</DialogDescription></DialogHeader>{draftAdminAccount && <form className="stack-form" onSubmit={submitAdminAccount}>
      <div className="field"><Label htmlFor="admin-account-name">Nama</Label><Input id="admin-account-name" autoComplete="name" required minLength={2} maxLength={100} value={draftAdminAccount.display_name} onChange={event => setDraftAdminAccount({ ...draftAdminAccount, display_name: event.target.value })} /></div>
      <div className="field"><Label htmlFor="admin-account-email">Email</Label><Input id="admin-account-email" type="email" autoComplete="email" required value={draftAdminAccount.email} onChange={event => setDraftAdminAccount({ ...draftAdminAccount, email: event.target.value })} /></div>
      {draftAdminAccount.id && <label className="admin-account-active"><Checkbox checked={draftAdminAccount.is_active} onCheckedChange={checked => setDraftAdminAccount({ ...draftAdminAccount, is_active: checked === true })} /><span><b>Akun aktif</b><small>Nonaktifkan untuk memblokir akses admin tanpa menghapus akun.</small></span></label>}
      {adminAccountsError && <p className="inline-error" role="alert">{adminAccountsError}</p>}
      <DialogFooter><Button type="button" variant="outline" onClick={() => { setDialog(null); setDraftAdminAccount(null); }}>Batal</Button><Button type="submit" disabled={adminAccountsBusy}>{adminAccountsBusy ? "Menyimpan..." : "Simpan"}</Button></DialogFooter>
    </form>}</DialogContent></Dialog>
    <Dialog open={dialog === "review"} onOpenChange={open => !open && setDialog(null)}><DialogContent className="review-dialog"><DialogHeader><p className="eyebrow">{selected?.id}</p><DialogTitle>{selected?.name} · {selected?.purpose}</DialogTitle><DialogDescription>Detail permintaan reservasi dan keputusan kantor gereja.</DialogDescription></DialogHeader>{selected && <><div className="review-summary"><div><span>Status</span><StatusBadge status={selected.status} /></div><div><span>Ruangan</span><b>{selected.room}</b></div><div><span>Jadwal</span><b>{formatDate(selected.date)} · {selected.start}–{selected.end}</b></div><div><span>Pemohon</span><b>{selected.name} · {selected.email}</b></div><div><span>Peserta</span><b>{selected.attendees} orang</b></div></div><div className="field"><Label htmlFor="decision-note">Catatan keputusan</Label><Textarea id="decision-note" defaultValue={selected.decisionNote} placeholder="Catatan untuk pemohon" /></div></>}<DialogFooter><Button variant="destructive" onClick={() => makeDecision("Ditolak")}>Tolak</Button><Button onClick={() => makeDecision("Disetujui")}>Setujui permintaan</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={dialog === "room"} onOpenChange={open => { if (!open) { setDialog(null); setRoomImageUpload(null); setRoomImageError(""); } }}>
      <DialogContent className="room-edit-dialog">
        <DialogHeader>
          <DialogTitle>{selectedRoom ? "Edit ruangan" : "Tambah ruangan"}</DialogTitle>
          <DialogDescription>Informasi ini digunakan pada daftar, formulir reservasi, dan halaman detail publik.</DialogDescription>
        </DialogHeader>
        <form className="room-edit-form" id="room-form" onSubmit={submitRoom}>
          <div className="room-edit-column">
            <div className="room-edit-section-heading"><span>01</span><div><h3>Informasi ruangan</h3><p>Nama, kapasitas, dan lokasi.</p></div></div>
            <div className="field"><Label htmlFor="room-name">Nama ruangan</Label><Input id="room-name" name="name" required defaultValue={draftRoom?.name} /></div>
            <div className="field"><Label htmlFor="room-capacity">Kapasitas</Label><Input id="room-capacity" name="capacity" type="number" required defaultValue={draftRoom?.capacity} /></div>
            <div className="field"><Label htmlFor="room-location">Lokasi</Label><Input id="room-location" name="location" defaultValue={draftRoom?.location} /></div>
            <div className="room-edit-section-heading"><span>03</span><div><h3>Tentang ruangan</h3><p>Judul dan deskripsi yang tampil di halaman detail publik.</p></div></div>
            <div className="field"><Label htmlFor="room-eyebrow">Label bagian</Label><Input id="room-eyebrow" name="eyebrow" defaultValue={draftRoom?.eyebrow ?? "TENTANG RUANGAN"} placeholder="TENTANG RUANGAN" /></div>
            <div className="field"><Label htmlFor="room-headline">Judul utama</Label><Input id="room-headline" name="headline" defaultValue={draftRoom?.headline ?? "Ruang untuk berkegiatan dengan nyaman"} placeholder="Ruang untuk berkegiatan dengan nyaman" /></div>
            <div className="field"><Label htmlFor="room-summary">Kalimat ringkas</Label><Input id="room-summary" name="summary" defaultValue={draftRoom?.summary ?? ""} placeholder="Informasi dan fasilitas yang tersedia di ruangan ini." /></div>
            <div className="field"><Label htmlFor="room-description">Deskripsi lengkap</Label><Textarea id="room-description" name="description" rows={4} defaultValue={draftRoom?.description ?? ""} placeholder="Jelaskan penggunaan, suasana, dan hal penting yang perlu diketahui pemohon." /><small className="helper-text">Tampil di bagian Tentang ruangan pada halaman publik.</small></div>
          </div>
          <div className="room-edit-column">
            <div className="room-edit-section-heading"><span>02</span><div><h3>Foto & fasilitas</h3><p>Tambahkan gambaran ruang untuk pemohon.</p></div></div>
            <div className="field room-image-field"><Label htmlFor="room-image"><Upload /> Foto ruangan</Label><div className="room-image-preview"><Image src={roomImagePreview} alt="Pratinjau foto ruangan" width={480} height={180} unoptimized={roomImagePreview.startsWith("data:")} /></div><Input id="room-image" type="file" accept="image/jpeg,image/png,image/webp" onChange={handleRoomImageChange} aria-describedby="room-image-help" />{roomImageUpload && <Button type="button" variant="ghost" size="sm" className="room-image-reset" onClick={() => { setRoomImageUpload(null); setRoomImageError(""); }}>Gunakan foto saat ini</Button>}<small id="room-image-help" className="helper-text">JPG, PNG, atau WebP · maks. 8 MB. Foto dioptimalkan otomatis sebelum disimpan.</small>{roomImageError && <p className="inline-error" role="alert">{roomImageError}</p>}</div>
            <div className="field"><Label htmlFor="room-features">Fasilitas, pisahkan dengan koma</Label><Input id="room-features" name="features" defaultValue={draftRoom?.features.join(", ") ?? ""} /></div>
          </div>
        </form>
        <DialogFooter className="room-dialog-footer"><Button type="submit" form="room-form">Simpan ruangan</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <Dialog open={dialog === "new-booking"} onOpenChange={open => !open && setDialog(null)}><DialogContent><DialogHeader><DialogTitle>Buat reservasi</DialogTitle><DialogDescription>Buat jadwal reservasi atas nama pemohon.</DialogDescription></DialogHeader><form className="form-grid" onSubmit={submitAdminBooking}><div className="field"><Label>Nama pemohon</Label><Input name="name" required /></div><div className="field"><Label>Email</Label><Input name="email" type="email" required /></div><div className="field"><Label>Ruangan</Label><Select name="room" defaultValue={rooms[0]?.name}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{rooms.map(room => <SelectItem value={room.name} key={room.id}>{room.name}</SelectItem>)}</SelectContent></Select></div><div className="field"><Label>Tanggal</Label><Input name="date" type="date" required defaultValue="2026-12-20" /></div><div className="field"><Label>Waktu mulai</Label><Input name="start" type="time" defaultValue="09:00" /></div><div className="field"><Label>Waktu selesai</Label><Input name="end" type="time" defaultValue="11:00" /></div><div className="field full"><Label>Kegiatan</Label><Input name="purpose" required /></div><DialogFooter className="full"><Button type="submit">Simpan reservasi</Button></DialogFooter></form></DialogContent></Dialog>
    {toast && <div role="status" className="toast-message">{toast}</div>}
  </div>;
}

