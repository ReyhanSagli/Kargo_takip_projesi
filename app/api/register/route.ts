import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(req: Request) {
  try {
    const { name, email, password, role } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json({ message: "Lütfen tüm alanları doldurun." }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json({ message: "Bu e-posta adresi zaten kullanılıyor." }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    if (!process.env.DATABASE_URL) {
       return NextResponse.json({ message: "Sistem hatası: Veritabanı bağlantısı bulunamadı." }, { status: 500 });
    }

    const user = await (prisma.user as any).create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: role || "COURIER",
      },
    });

    return NextResponse.json({ message: "Kayıt başarılı", user: { id: user.id, email: user.email } }, { status: 201 });
  } catch (error: any) {
    console.error("Kayıt hatası:", error);
    return NextResponse.json({ message: `Kayıt hatası: ${error.message || "Bilinmiyor"}` }, { status: 500 });
  }
}
