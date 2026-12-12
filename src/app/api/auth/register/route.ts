import { prisma } from "@/lib/db"
import { NextResponse } from "next/server"
import { hash } from "bcryptjs"
import { validatePhoneNumber } from "@/lib/phone"

export const dynamic = "force-dynamic"

export async function POST(req: Request) {
    try {
        const { name, email, phone, classLevel, password } = await req.json()

        if (!email || !password) {
            return NextResponse.json(
                { message: "Missing required fields" },
                { status: 400 }
            )
        }

        let normalizedPhone: string | undefined = undefined
        if (phone) {
            const phoneCheck = validatePhoneNumber(String(phone))
            if (!phoneCheck.valid) {
                return NextResponse.json(
                    { message: phoneCheck.error || "Invalid phone number" },
                    { status: 400 }
                )
            }
            normalizedPhone = phoneCheck.e164
        }

        const exists = await prisma.user.findUnique({
            where: { email },
        })

        if (exists) {
            return NextResponse.json(
                { message: "User already exists" },
                { status: 400 }
            )
        }

        const hashedPassword = await hash(password, 10)

        const newUser = await prisma.user.create({
            data: {
                name,
                email,
                phone: normalizedPhone,
                password: hashedPassword,
                role: "STUDENT",
            },
        })

        if (classLevel) {
            const parsedClass = Number(classLevel)
            if (!isNaN(parsedClass)) {
                try {
                    await prisma.$executeRawUnsafe(
                        'ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "classLevel" INTEGER'
                    )
                    await prisma.$executeRawUnsafe(
                        'UPDATE "User" SET "classLevel" = $1 WHERE id = $2',
                        parsedClass,
                        newUser.id
                    )
                } catch {
                    // Ignore if column update fails
                }
            }
        }

        return NextResponse.json(
            { message: "User created successfully" },
            { status: 201 }
        )
    } catch (error) {
        return NextResponse.json(
            { message: "Internal server error" },
            { status: 500 }
        )
    }
}
