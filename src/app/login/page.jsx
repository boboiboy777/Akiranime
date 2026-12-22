"use client"
import { signIn } from "next-auth/react"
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
        const result = await signIn("credentials", {
            email: form.get("email"),
            password: form.get("password"),
            redirect: false,
        })
        setLoading(false)
        if (result?.error) {
            setError("Email atau password salah")
            return
        }
        router.push("/users/dashboard")
        router.refresh()
    }

    return (
        <section className="max-w-md mx-auto py-10 px-4">
            <h1 className="text-2xl font-bold text-center mb-6">Login Akiranime</h1>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <input name="email" type="email" required placeholder="Email" className="border rounded px-4 py-3 text-black" />
                <input name="password" type="password" required placeholder="Password" className="border rounded px-4 py-3 text-black" />
                {error ? <p className="text-red-500 text-sm">{error}</p> : null}
                <button disabled={loading} className="bg-on-dark text-on-primary py-3 rounded font-bold disabled:opacity-50">
                    {loading ? "Memproses..." : "Login"}
                </button>
            </form>
            <p className="text-center mt-4 text-sm">Belum punya akun? <Link href="/register" className="underline">Daftar</Link></p>
        </section>
    )
}

export default Page
