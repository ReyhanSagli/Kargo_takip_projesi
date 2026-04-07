"use client";
import { useSession, signOut } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import MapClient from "@/app/map/MapClient";
import ProfileModal from "@/components/ProfileModal";

export default function MapPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  if (status === "loading" || !session) {
    return <div className="h-screen bg-slate-900 flex items-center justify-center text-white">Yükleniyor...</div>;
  }

  return (
    <div className="h-screen w-screen bg-slate-900 text-slate-100 overflow-hidden relative">
      <div className="absolute top-6 right-6 z-[1000] flex gap-3">
        <button 
          onClick={() => setShowProfile(true)}
          className="bg-slate-900/80 backdrop-blur-md hover:bg-blue-500/20 text-blue-400 border border-blue-500/40 px-5 py-2.5 rounded-full text-xs font-bold transition-all shadow-xl flex items-center gap-1.5"
        >
          👤 Profil
        </button>
        <button 
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="bg-slate-900/80 backdrop-blur-md hover:bg-red-500/20 text-red-500 border border-red-500/40 px-5 py-2.5 rounded-full text-xs font-bold transition-all shadow-xl"
        >
          Çıkış Yap
        </button>
      </div>
      <MapClient />

      {showProfile && <ProfileModal onClose={() => setShowProfile(false)} />}
    </div>
  );
}
