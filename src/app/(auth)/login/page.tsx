import { LoginForm } from "@/components/auth/login-form"
import Link from "next/link"

const LoginPage = () => {
  return (
    <div className='w-full h-screen flex flex-col items-center justify-center align-middle gap-4'>
      <LoginForm />

      <div className="w-full flex items-center justify-center">
        <p className="text-sm text-muted-foreground">Don't have an account? <Link href="/register" className="text-primary hover:underline">Register</Link></p>
      </div>
    </div>
  )
}

export default LoginPage