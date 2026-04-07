import { prisma } from "../lib/prisma";
import { calculateDeliveryOrder, COURIER_START_LAT, COURIER_START_LNG, Point } from "./algorithm";

export async function getCurrentLocation() {
  const lastDelivered = await prisma.cargo.findFirst({
    where: { status: "teslim edildi" },
    orderBy: { updatedAt: 'desc' }
  });

  if (lastDelivered) {
    return { lat: lastDelivered.lat, lng: lastDelivered.lng };
  }
  
  return { lat: COURIER_START_LAT, lng: COURIER_START_LNG };
}

export async function updateOrders() {
  const pendingCargos = await prisma.cargo.findMany({ where: { status: "bekliyor" } });
  if (pendingCargos.length === 0) return;

  const currentLoc = await getCurrentLocation();

  const points: Point[] = [
    { id: "START", lat: currentLoc.lat, lng: currentLoc.lng },
    ...pendingCargos.map(c => ({ id: c.id, lat: c.lat, lng: c.lng }))
  ];

  const orderedPoints = await calculateDeliveryOrder(points);
  
  let currentOrder = 1;
  for (const point of orderedPoints) {
    if (point.id !== "START") {
      await prisma.cargo.update({
        where: { id: point.id },
        data: { order: currentOrder++ }
      });
    }
  }
}
