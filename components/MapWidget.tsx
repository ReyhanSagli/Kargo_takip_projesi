import { useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents, GeoJSON, Polyline } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { io } from "socket.io-client";
import { COURIER_START_LAT, COURIER_START_LNG } from "../utils/algorithm";

const DefaultIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Courier is Neon Phosphorous Green
const CourierIcon = new L.Icon({ 
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

interface MapWidgetProps {
  initialCargos: any[];
  currentLocation?: { lat: number; lng: number } | null;
  mode: "admin" | "courier";
  onLocationSelect?: (lat: number, lng: number) => void;
  onRefresh?: () => void;
  onDeliver?: (id: string) => void;
  onRouteCalculated?: (distanceKm: number, durationMin: number) => void;
  onNextStopUpdate?: (cargo: any) => void;
}

function ClickHandler({ onLocationSelect }: { onLocationSelect?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e: any) {
      if (onLocationSelect) {
        onLocationSelect(e.latlng.lat, e.latlng.lng);
      }
    },
  });
  return null;
}

export default function MapWidget({ initialCargos, currentLocation, mode, onLocationSelect, onRefresh, onDeliver, onRouteCalculated, onNextStopUpdate }: MapWidgetProps) {
  const [cargos, setCargos] = useState(initialCargos);
  const [routeGeoJSON, setRouteGeoJSON] = useState<any>(null);
  const [fallbackPath, setFallbackPath] = useState<[number, number][]>([]);

  useEffect(() => {
    setCargos(initialCargos);
  }, [initialCargos]);

  useEffect(() => {
    // Socket.io integration to listen for live updates
    const socket = io();
    socket.on("refresh-map", () => {
      console.log("Map refresh triggered via socket...");
      if (onRefresh) onRefresh();
    });

    return () => {
      socket.disconnect();
    };
  }, [onRefresh]);

  const pendingCargos = (cargos || []).filter((c: any) => c.status === "bekliyor").sort((a: any, b: any) => (a.order || 99) - (b.order || 99));

  useEffect(() => {
    if (onNextStopUpdate) {
      onNextStopUpdate(pendingCargos.length > 0 ? pendingCargos[0] : null);
    }
  }, [pendingCargos.length, onNextStopUpdate]);

  const actualStartLat = currentLocation ? currentLocation.lat : COURIER_START_LAT;
  const actualStartLng = currentLocation ? currentLocation.lng : COURIER_START_LNG;

  useEffect(() => {
    let active = true;

    const fetchOSRMRoute = async () => {
      // Clear previous
      setRouteGeoJSON(null);
      setFallbackPath([]);

      const manualFallback = () => {
        const path: [number, number][] = [[actualStartLat, actualStartLng], ...pendingCargos.map((c: any) => [c.lat, c.lng] as [number, number])];
        if (pendingCargos.length === 0 && (actualStartLat !== COURIER_START_LAT || actualStartLng !== COURIER_START_LNG)) {
            path.push([COURIER_START_LAT, COURIER_START_LNG]);
        }
        setFallbackPath(path);
      };

      if (pendingCargos.length === 0) {
        if (actualStartLat !== COURIER_START_LAT || actualStartLng !== COURIER_START_LNG) {
          const points = [
            [actualStartLng, actualStartLat],
            [COURIER_START_LNG, COURIER_START_LAT]
          ];
          const coordinatesString = points.map(p => `${p[0]},${p[1]}`).join(";");
          const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordinatesString}?geometries=geojson&overview=full`;
          try {
            const response = await fetch(osrmUrl);
            const data = await response.json();
            if (active && data.code === "Ok" && data.routes && data.routes.length > 0) {
               const route = data.routes[0];
               setRouteGeoJSON(route.geometry);
               if (onRouteCalculated) {
                 onRouteCalculated(route.distance / 1000, route.duration / 60);
               }
            } else {
              manualFallback();
            }
          } catch (e) {
            manualFallback();
            console.error("OSRM Route Error returning to base:", e);
          }
        } else {
          if (onRouteCalculated) onRouteCalculated(0, 0);
        }
        return;
      }

      const points = [
        [actualStartLng, actualStartLat], 
        ...pendingCargos.map((c: any) => [parseFloat(c.lng), parseFloat(c.lat)])
      ];

      const coordinatesString = points.map(p => `${p[0]},${p[1]}`).join(";");
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordinatesString}?geometries=geojson&overview=full`;

      try {
        const response = await fetch(osrmUrl);
        const data = await response.json();

        if (active && data.code === "Ok" && data.routes && data.routes.length > 0) {
          const route = data.routes[0];
          setRouteGeoJSON(route.geometry);
          
          if (onRouteCalculated) {
            const distanceKm = route.distance / 1000;
            const durationMin = route.duration / 60;
            onRouteCalculated(distanceKm, durationMin);
          }
        } else {
          manualFallback();
        }
      } catch (err) {
        manualFallback();
        console.error("OSRM Route Error:", err);
      }
    };

    fetchOSRMRoute();

    return () => { active = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify({ pendingCargos, actualStartLat, actualStartLng })]);

  return (
    <div className="h-full w-full bg-slate-900 z-0 relative">
      <MapContainer 
        center={[actualStartLat, actualStartLng]} 
        zoom={13} 
        style={{ height: "100%", width: "100%", zIndex: 1, cursor: mode === "admin" ? "crosshair" : "default" }}
        className="h-full w-full"
      >
        <TileLayer
          url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
          attribution="Tiles &copy; Esri"
        />
        {mode === "admin" && <ClickHandler onLocationSelect={onLocationSelect} />}

        <Marker position={[actualStartLat, actualStartLng]} icon={CourierIcon}>
          <Popup>
            <div className="text-slate-900 font-bold">
              {pendingCargos.length === 0 && (actualStartLat !== COURIER_START_LAT || actualStartLng !== COURIER_START_LNG) 
                ? "Merkeze Dönülüyor" 
                : pendingCargos.length === 0 
                  ? "Dağıtım Merkezi (Bekliyor)" 
                  : "Kurye Mevcut Konumu"}
            </div>
          </Popup>
        </Marker>

        {pendingCargos.map((cargo: any, idx: number) => (
          <Marker key={cargo.id} position={[cargo.lat, cargo.lng]}>
            <Popup>
               <div className="text-slate-900 flex flex-col gap-2">
                <div>
                  <strong>Hedef {idx + 1}</strong> <br/>
                  Sıra No: {cargo.order}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}

        {routeGeoJSON && (
          <GeoJSON 
            key={JSON.stringify(routeGeoJSON)} // Force update when path changes
            data={routeGeoJSON} 
            style={{ color: "#eab308", weight: 5, opacity: 0.9 }} 
          />
        )}

        {fallbackPath.length > 1 && !routeGeoJSON && (
           <Polyline 
             positions={fallbackPath} 
             color="#eab308" 
             weight={4} 
             dashArray="10, 10" 
             opacity={0.7} 
           />
        )}
      </MapContainer>
    </div>
  );
}
