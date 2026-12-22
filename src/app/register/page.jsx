"use client"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"

const Page = () => {
    const router = useRouter()
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(false)

    const handleSubmit = async (event) => {
        event.preventDefault()
        setLoading(true)
        setError("")
        const form = new FormData(event.currentTarget)
        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: form.get("name"), email: form.get("email"), password: form.get("password") }),
        })
        setLoading(false)
        if (!response.ok) {
            const data = await response.json().catch(() => ({}))
            setError(data.message || "Pendaftaran gagal")
            return
        }
        router.push("/login")
    }

    return (
        <section className="max-w-md mx-auto py-10 px-4">
            <h1 className="text-2xl font-bold text-center mb-6">Daftar Akiranime</h1>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <input name="name" type="text" required placeholder="Nama" className="border rounded px-4 py-3 text-black" />
                <input name="email" type="email" required placeholder="Email" className="border rounded px-4 py-3 text-black" />
                <input name="password" type="password" required minLength={6} placeholder="Password (min. 6 karakter)" className="border rounded px-4 py-3 text-black" />
                {error ? <p className="text-red-500 text-sm">{error}</p> : null}
                <button disabled={loading} className="bg-on-dark text-on-primary py-3 rounded font-bold disabled:opacity-50">
                    {loading ? "Memproses..." : "Daftar"}
                </button>
            </form>
            <p className="text-center mt-4 text-sm">Sudah punya akun? <Link href="/login" className="underline">Login</Link></p>
        </section>
    )
}

export default Page
