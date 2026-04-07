import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function PUT(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ message: "Oturum açmadınız." }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const { name, email, password } = await req.json();

    if (!name || !email) {
      return NextResponse.json({ message: "İsim ve e-posta zorunludur." }, { status: 400 });
    }

    // Checking if another user is using the same email
    const existingEmail = await prisma.user.findFirst({
      where: {
        email: email,
        NOT: { id: userId },
      },
    });

    if (existingEmail) {
      return NextResponse.json({ message: "Bu e-posta adresi başka bir hesap tarafından kullanılıyor." }, { status: 400 });
    }

    const updateData: any = {
      name,
      email,
    };

    if (password && password.trim().length > 0) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    await prisma.user.update({
      where: { id: userId },
      data: updateData,
    });

    return NextResponse.json({ message: "Profil başarıyla güncellendi." }, { status: 200 });
  } catch (error: any) {
    console.error("Profil güncelleme hatası:", error);
    return NextResponse.json({ message: "Profil güncellenirken bir hata oluştu." }, { status: 500 });
  }
}
