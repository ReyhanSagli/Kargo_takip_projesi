"use client";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";

const MapWidget = dynamic(() => import("../../components/MapWidget"), { ssr: false });

export default function MapClient() {
  const [cargos, setCargos] = useState([]);
  const [currentLocation, setCurrentLocation] = useState<any>(null);
  const [distanceKm, setDistanceKm] = useState(0);
  const [durationMin, setDurationMin] = useState(0);
  const [nextStop, setNextStop] = useState<any>(null);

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
  }, []);

  const handleDeliver = async (id: string) => {
    await fetch(`/api/cargos/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "teslim edildi" }),
    });
    await fetchCargos();
    // Emit socket to refresh other clients including admin
    const { io } = await import("socket.io-client");
    const socket = io();
    socket.emit("cargo-updated");
  };

  return (
    <>
      <div className="absolute top-6 left-6 z-[1000] flex flex-col gap-4">
        {/* Floating HUD Widget */}
        <div className="bg-slate-900/90 backdrop-blur-md p-5 rounded-2xl border border-slate-700/50 shadow-2xl min-w-[240px]">
          <div className="flex items-center gap-2 mb-4 pb-4 border-b border-slate-700/50">
             <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
             </span>
             <span className="text-emerald-400 font-bold text-sm tracking-wide uppercase italic">Live Ops HUD v2.0</span>
          </div>
          
          <div className="flex flex-col gap-5">
            {/* Next Stop - Glowing Info */}
            <div className="bg-emerald-950/30 p-4 rounded-xl border border-emerald-500/20 shadow-inner">
               <div className="text-emerald-500/70 text-[10px] uppercase tracking-tighter font-bold mb-1 flex items-center gap-1">
                 🎯 Sıradaki Hedef
               </div>
               <div className="text-emerald-400 font-bold text-base truncate mb-3">
                 {nextStop ? (
                   `🚚 Paket #${nextStop.order} (${nextStop.lat.toFixed(4)}, ${nextStop.lng.toFixed(4)})`
                 ) : (
                   <span className="text-blue-400 animate-pulse">🏁 Tüm Paketler Teslim Edildi, Merkeze Dönülüyor...</span>
                 )}
               </div>

               {nextStop && (
                 <button 
                  onClick={() => handleDeliver(nextStop.id)}
                  className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 rounded-lg shadow-lg font-bold transition-all text-sm uppercase tracking-widest active:scale-95"
                 >
                   ✅ Teslim Et
                 </button>
               )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-slate-400 text-[10px] uppercase tracking-wider font-semibold mb-1">
                  🛣️ Mesafe
                </div>
                <div className="text-slate-100 font-bold text-xl">{distanceKm.toFixed(1)} <span className="text-[10px] text-slate-500 uppercase">km</span></div>
              </div>
              <div>
                <div className="text-slate-400 text-[10px] uppercase tracking-wider font-semibold mb-1">
                  ⏱️ Varış
                </div>
                <div className="text-slate-100 font-bold text-xl">{Math.ceil(durationMin)} <span className="text-[10px] text-slate-500 uppercase">dk</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <MapWidget 
        initialCargos={cargos} 
        currentLocation={currentLocation} 
        mode="courier" 
        onRefresh={fetchCargos} 
        onDeliver={handleDeliver} 
        onRouteCalculated={(km, min) => {
          setDistanceKm(km);
          setDurationMin(min);
        }}
        onNextStopUpdate={(cargo) => setNextStop(cargo)}
      />
    </>
  );
}
