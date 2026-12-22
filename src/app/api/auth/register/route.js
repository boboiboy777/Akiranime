import prisma from "@/libs/prisma"
import bcrypt from "bcryptjs"
import { NextResponse } from "next/server"

export async function POST(request) {
    const { name, email, password } = await request.json()
    if (!name || !email || !password) {
        return NextResponse.json({ message: "Nama, email, dan password wajib diisi" }, { status: 400 })
    }
    if (password.length < 6) {
        return NextResponse.json({ message: "Password minimal 6 karakter" }, { status: 400 })
    }
    const normalizedEmail = email.trim().toLowerCase()
    const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
    if (existing) {
        return NextResponse.json({ message: "Email sudah terdaftar, silakan login" }, { status: 409 })
    }
    const hashed = await bcrypt.hash(password, 10)
    const user = await prisma.user.create({
        data: { name: name.trim(), email: normalizedEmail, password: hashed },
    })
    return NextResponse.json({ id: user.id, email: user.email }, { status: 201 })
}
