import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { updateOrders, getCurrentLocation } from "../../../utils/orderUpdater";

export async function GET() {
  try {
    const cargos = await prisma.cargo.findMany({
      orderBy: [
        { status: 'asc' }, 
        { order: 'asc' }
      ]
    });
    
    const currentLocation = await getCurrentLocation();

    return NextResponse.json({ cargos, currentLocation });
  } catch (err: any) {
    return NextResponse.json({ error: "Veriler alınamadı" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { lat, lng } = await req.json();
    if (lat == null || lng == null) return NextResponse.json({ error: "Koordinatlar eksik" }, { status: 400 });

    const cargo = await prisma.cargo.create({
      data: { lat, lng, status: "bekliyor" }
    });

    await updateOrders();

    return NextResponse.json({ cargo });
  } catch (err: any) {
    return NextResponse.json({ error: "Kargo eklenemedi" }, { status: 500 });
  }
}
