import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";
import { updateOrders } from "../../../../utils/orderUpdater";

export async function PUT(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const { status } = await req.json();
    
    // update status, set order to null if delivered or cancelled to drop it from ranking
    const cargo = await prisma.cargo.update({
      where: { id },
      data: { status, order: (status === "teslim edildi" || status === "iptal edildi") ? null : undefined }
    });

    await updateOrders();

    return NextResponse.json({ cargo });
  } catch (err: any) {
    return NextResponse.json({ error: "Kargo güncellenemedi" }, { status: 500 });
  }
}

export async function DELETE(req: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    await prisma.cargo.delete({ where: { id } });
    await updateOrders();
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: "Kargo silinemedi" }, { status: 500 });
  }
}
