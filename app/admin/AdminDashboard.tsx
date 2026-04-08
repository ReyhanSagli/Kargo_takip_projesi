"use client";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { io } from "socket.io-client";

// Leaflet'in no-ssr yüklenmesi
const MapWidget = dynamic(() => import("../../components/MapWidget"), { ssr: false });

export default function AdminDashboard() {
  const [cargos, setCargos] = useState([]);
  const [currentLocation, setCurrentLocation] = useState<any>(null);
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [distanceKm, setDistanceKm] = useState(0);
  const [durationMin, setDurationMin] = useState(0);
  const [socket, setSocket] = useState<any>(null);

  const fetchCargos = async () => {
    try {
      const res = await fetch("/api/cargos");
      const data = await res.json();
      if(data.cargos) setCargos(data.cargos);
      if(data.currentLocation) setCurrentLocation(data.currentLocation);
    } catch(err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchCargos();
    const sock = io();
    setSocket(sock);
    return () => { sock.disconnect(); };
  }, []);

  const handleAddCargo = async (e: any) => {
    e.preventDefault();
    await fetch("/api/cargos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lat: parseFloat(lat), lng: parseFloat(lng) }),
    });
    setLat("");
    setLng("");
    await fetchCargos();
    if(socket) socket.emit("cargo-updated");
  };

  const handleDeliver = async (id: string) => {
    await fetch(`/api/cargos/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "teslim edildi" }),
    });
    await fetchCargos();
    if(socket) socket.emit("cargo-updated");
  };

  const handleCancel = async (id: string) => {
    await fetch(`/api/cargos/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "iptal edildi" }),
    });
    await fetchCargos();
    if(socket) socket.emit("cargo-updated");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pb-2 flex-1 min-h-0">
      {/* Sol Taraf - Ekleme Formu ve Admin Haritası */}
      <div className="flex flex-col gap-2 min-h-0">
        <form onSubmit={handleAddCargo} className="bg-slate-800 p-2 rounded-2xl shadow-xl border border-slate-700 flex flex-col gap-1.5">
          <div>
            <h2 className="text-sm font-bold text-slate-100 flex items-center gap-1.5">📦 Yeni Kargo Ekle</h2>
            <p className="text-slate-400 text-[10px] mt-0.5">Haritaya tıklayarak veya manuel koordinat girerek ekleme yapın.</p>
          </div>
          <div className="flex gap-2 items-center">
            <input required type="number" step="any" placeholder="Enlem (Lat)" value={lat} onChange={(e) => setLat(e.target.value)} className="w-full bg-slate-900 border border-slate-600 focus:border-emerald-500 rounded-md px-1.5 py-1 text-xs text-white outline-none transition-colors" />
            <input required type="number" step="any" placeholder="Boylam (Lng)" value={lng} onChange={(e) => setLng(e.target.value)} className="w-full bg-slate-900 border border-slate-600 focus:border-emerald-500 rounded-md px-1.5 py-1 text-xs text-white outline-none transition-colors" />
            <button type="submit" className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-1 px-3 rounded-md shadow-lg hover:shadow-emerald-600/20 transition-all whitespace-nowrap text-[11px]">
              Ekle
            </button>
          </div>
        </form>
        <div className="rounded-2xl overflow-hidden relative shadow-lg flex-1 min-h-0 border border-slate-700">
          <MapWidget 
            initialCargos={cargos} 
            currentLocation={currentLocation}
            mode="admin" 
            onLocationSelect={(l, ln) => { setLat(l.toString()); setLng(ln.toString()); }}
            onRefresh={fetchCargos}
            onRouteCalculated={(km, min) => {
              setDistanceKm(km);
              setDurationMin(min);
            }}
          />
        </div>
      </div>

      {/* Sağ Taraf - İstatistikler ve Kargo Listesi */}
      <div className="flex flex-col gap-2 min-h-0">
        {/* İstatistik Göstergeleri (Rozet şeklinde) */}
        <div className="flex gap-2">
          <div className="flex-1 bg-slate-800 py-1.5 px-2 rounded-xl border border-slate-700 flex justify-between items-center shadow-md hover:shadow-emerald-900/20 hover:border-emerald-700/50 transition-colors">
             <span className="text-slate-400 text-[9px] uppercase tracking-wider font-semibold flex items-center gap-1">🛣️ Mesafe</span>
             <span className="text-emerald-400 font-bold text-xs">{distanceKm.toFixed(1)} km</span>
          </div>
          <div className="flex-1 bg-slate-800 py-1.5 px-2 rounded-xl border border-slate-700 flex justify-between items-center shadow-md hover:shadow-blue-900/20 hover:border-blue-700/50 transition-colors">
             <span className="text-slate-400 text-[9px] uppercase tracking-wider font-semibold flex items-center gap-1">⏱️ Süre</span>
             <span className="text-blue-400 font-bold text-xs">{Math.ceil(durationMin)} dk</span>
          </div>
        </div>

        <div className="bg-slate-800 p-3 rounded-2xl shadow-xl border border-slate-700 flex flex-col flex-1 min-h-0">
           <h2 className="text-sm font-bold mb-2 text-slate-100 flex items-center gap-1.5 shrink-0">📋 Teslimat Listesi</h2>
           <div className="overflow-y-auto flex-1 min-h-0 pr-1.5 space-y-1.5 custom-scrollbar">
            {cargos.length === 0 ? (
               <div className="text-center text-slate-400 mt-6 text-sm">
                 Bekleyen kargo bulunmuyor.
               </div>
            ) : (
                cargos.map((cargo: any) => (
                  <div key={cargo.id} className="bg-slate-900 border border-slate-700/50 p-2 rounded-xl flex items-center justify-between hover:border-slate-600 transition-colors shadow-sm">
                    <div>
                      {cargo.status === "bekliyor" ? (
                        <div className="text-emerald-400 font-semibold text-[11px] flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse block"></span> 
                          Sıra No: {cargo.order}
                        </div>
                      ) : cargo.status === "teslim edildi" ? (
                        <div className="text-slate-500 font-semibold text-[11px] flex items-center gap-1">
                           <span className="w-1 h-1 rounded-full bg-slate-600 block"></span>
                           Teslim Edildi 
                           <span className="ml-auto text-[9px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded-md border border-slate-700/50 font-mono">
                             🕒 {new Date(cargo.updatedAt).toLocaleTimeString("tr-TR", { hour: '2-digit', minute: '2-digit' })}
                           </span>
                        </div>
                      ) : (
                        <div className="text-slate-500 font-semibold text-[11px] flex items-center gap-1 italic opacity-60">
                           <span className="w-1 h-1 rounded-full bg-red-900 block"></span>
                           İptal Edildi
                           <span className="ml-auto text-[9px] bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded-md border border-slate-700/50 font-mono">
                             🕒 {new Date(cargo.updatedAt).toLocaleTimeString("tr-TR", { hour: '2-digit', minute: '2-digit' })}
                           </span>
                        </div>
                      )}
                      
                      <div className="text-slate-400 text-[9px] mt-0.5 font-mono bg-slate-800/50 inline-block px-1 py-0.5 rounded">
                        {cargo.lat.toFixed(6)}, {cargo.lng.toFixed(6)}
                      </div>
                    </div>
                    <div className="flex gap-1.5 isolate">
                      {cargo.status === "bekliyor" && (
                         <button onClick={() => handleDeliver(cargo.id)} className="bg-emerald-600 hover:bg-emerald-500 text-white px-2 py-0.5 rounded text-[9px] font-bold shadow transition-colors">
                           Teslim
                         </button>
                      )}
                      <button onClick={() => handleCancel(cargo.id)} className="bg-slate-700 hover:bg-slate-600 text-white px-2 py-0.5 rounded text-[9px] font-bold shadow transition-colors">
                        İptal
                      </button>
                    </div>
                  </div>
                ))
            )}
           </div>
        </div>
      </div>
    </div>
  );
}
