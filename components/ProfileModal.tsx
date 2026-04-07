"use client";
import { useState, useEffect } from "react";
import { useSession, signOut } from "next-auth/react";

interface ProfileModalProps {
  onClose: () => void;
}

export default function ProfileModal({ onClose }: ProfileModalProps) {
  const { data: session } = useSession();
  
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (session?.user) {
      setName(session.user.name || "");
      setEmail(session.user.email || "");
    }
  }, [session]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const res = await fetch("/api/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await res.json();

      if (res.ok) {
        setSuccess("Profiliniz güncellendi! Yeniden giriş yapmanız için yönlendiriliyorsunuz...");
        setTimeout(() => {
          signOut({ callbackUrl: "/login" });
        }, 2000);
      } else {
        setError(data.message || "Bir hata oluştu.");
      }
    } catch (err: any) {
      setError("Bağlantı hatası: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 isolate">
      <div className="bg-slate-800 border border-slate-700 w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="bg-slate-900 border-b border-slate-700/50 p-4 flex items-center justify-between">
          <h2 className="text-emerald-400 font-bold text-lg flex items-center gap-2">
            👤 Profil Ayarları
          </h2>
          <button 
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors p-1"
          >
            ❌
          </button>
        </div>

        <div className="p-5">
          {error && <div className="mb-4 bg-red-500/10 border border-red-500/30 text-red-500 text-xs p-2 rounded-lg">{error}</div>}
          {success && <div className="mb-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-500 text-xs p-2 rounded-lg">{success}</div>}
          
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-slate-400 text-xs mb-1 ml-1 font-semibold uppercase tracking-wider">Ad Soyad</label>
              <input 
                type="text" 
                required 
                value={name} 
                onChange={e => setName(e.target.value)} 
                className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none transition-colors"
              />
            </div>
            
            <div>
              <label className="block text-slate-400 text-xs mb-1 ml-1 font-semibold uppercase tracking-wider">E-Posta</label>
              <input 
                type="email" 
                required 
                value={email} 
                onChange={e => setEmail(e.target.value)} 
                className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-slate-400 text-xs mb-1 ml-1 font-semibold uppercase tracking-wider">Yeni Şifre</label>
              <input 
                type="password" 
                placeholder="Değiştirmek istemiyorsanız boş bırakın"
                value={password} 
                onChange={e => setPassword(e.target.value)} 
                className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl px-3 py-2 text-sm text-white outline-none transition-colors"
              />
            </div>

            <button 
              type="submit" 
              disabled={loading || !!success}
              className="mt-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-2.5 rounded-xl shadow-lg transition-all text-sm uppercase tracking-wide"
            >
              {loading ? "Kaydediliyor..." : "💾 Değişiklikleri Kaydet"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
