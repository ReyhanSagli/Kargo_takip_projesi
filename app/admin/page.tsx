"use client";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AdminDashboard from "./AdminDashboard";
import ProfileModal from "@/components/ProfileModal";

export default function AdminPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    } else if (status === "authenticated" && (session?.user as any)?.role === "COURIER") {
      router.push("/map");
    }
  }, [status, session, router]);

  if (status === "loading" || !session) {
    return <div className="h-screen bg-slate-900 flex items-center justify-center text-white">Yükleniyor...</div>;
  }

  return (
    <div className="p-2 h-screen overflow-hidden flex flex-col bg-slate-900 text-slate-100">
      <header className="mb-2 flex items-center justify-between shrink-0">
        <h1 className="text-xl font-bold text-slate-100 tracking-wide flex items-center gap-1.5">
           <span>📦</span>
          Kargo Yönetim Merkezi
        </h1>
        <div className="flex items-center gap-4">
          <div className="text-slate-400 bg-slate-800 px-4 py-2 rounded-full text-xs border border-slate-700 hidden sm:block">
            Admin: {session.user?.name || session.user?.email}
          </div>
          <button 
            onClick={() => setShowProfile(true)}
            className="bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/40 px-4 py-2 rounded-full text-xs font-bold transition-all shadow-lg flex items-center gap-1"
          >
            👤 Profil Ayarları
          </button>
          <button 
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/50 px-4 py-2 rounded-full text-xs font-bold transition-all shadow-lg"
          >
            Çıkış Yap
          </button>
        </div>
      </header>
      <AdminDashboard />
      
      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
    </div>
  );
}
