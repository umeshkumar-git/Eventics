import { AuthForm } from '@/components/auth/auth-form'
import { DebugEnv } from '@/components/debug-env'

export default function Home() {
  return (
    <div>
      <DebugEnv />
      <AuthForm />
    </div>
  )
}