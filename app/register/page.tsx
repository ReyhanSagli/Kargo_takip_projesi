"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("COURIER");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const res = await fetch("/api/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        email,
        password,
        role,
      }),
    });

    if (res.ok) {
      router.push("/login?registered=true");
    } else {
      const data = await res.json();
      setError(data.message || "Kayıt işlemi başarısız oldu.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 text-slate-100 p-4">
      <div className="w-full max-w-md bg-slate-800 p-8 rounded-3xl shadow-2xl border border-slate-700 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-400 to-blue-500" />
        
        <h2 className="text-3xl font-bold mb-2 text-center text-emerald-400">Yeni Hesap Oluştur</h2>
        <p className="text-slate-400 text-center mb-8">Kurye & Yönetim Paneline Katılın</p>

        {error && (
          <div className="mb-4 bg-red-900/30 border border-red-800/50 text-red-400 p-3 rounded-xl text-center text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="flex flex-col gap-5">
          <div>
            <label className="block text-slate-400 text-sm mb-1 ml-1">Ad Soyad</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-600 focus:border-emerald-500 rounded-xl p-3 text-white outline-none transition-colors"
              placeholder="Ahmet Yılmaz"
            />
          </div>

          <div>
            <label className="block text-slate-400 text-sm mb-1 ml-1">E-Posta</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-600 focus:border-emerald-500 rounded-xl p-3 text-white outline-none transition-colors"
              placeholder="kurye@kargo.com"
            />
          </div>

          <div>
            <label className="block text-slate-400 text-sm mb-1 ml-1">Şifre</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-600 focus:border-emerald-500 rounded-xl p-3 text-white outline-none transition-colors"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="block text-slate-400 text-sm mb-1 ml-1">Kullanıcı Rolü</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-600 focus:border-emerald-500 rounded-xl p-3 text-white outline-none transition-colors"
            >
              <option value="COURIER">Kurye</option>
              <option value="ADMIN">Yönetici (Admin)</option>
            </select>
          </div>

          <button
            type="submit"
            className="w-full mt-2 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-emerald-600/30 transition-all transform hover:-translate-y-0.5 active:translate-y-0"
          >
            Kayıt Ol
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-slate-500">
             Zaten hesabınız var mı? <Link href="/login" className="text-emerald-400 hover:underline">Giriş Yap</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
