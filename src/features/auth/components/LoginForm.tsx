import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { signIn } from '../hooks/useAuth'

export function LoginForm() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setIsLoading(true)
    try {
      await signIn(email, password)
      navigate('/dashboard')
    } catch {
      setError('Correo o contraseña incorrectos.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-secondary p-5">
      <div className="w-full max-w-sm space-y-6">
        <header className="text-center">
          <h1 className="text-3xl font-bold tracking-[0.14em] text-primary">ESLIDER</h1>
          <div className="mx-auto mb-2 mt-2.5 h-[3px] w-10 rounded-full bg-gold" aria-hidden="true" />
          <p className="text-muted-foreground">Ministerio de Formación</p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border bg-card p-5">
          <div className="space-y-1.5">
            <label htmlFor="email" className="text-sm font-semibold">Correo o usuario</label>
            <Input
              id="email"
              type="text"
              inputMode="email"
              placeholder="tu@correo.com"
              value={email}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
              required
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              className="h-13 text-base"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="password" className="text-sm font-semibold">Contraseña</label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="h-13 pr-12 text-base"
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                aria-pressed={showPassword}
                className="absolute right-1 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
              </button>
            </div>
          </div>
          {error && (
            <p role="alert" className="flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
              <AlertCircle className="size-4.5 shrink-0" aria-hidden="true" /> {error}
            </p>
          )}
          <Button type="submit" className="h-13 w-full text-base" disabled={isLoading}>
            {isLoading ? 'Ingresando…' : 'Ingresar'}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">¿Sin acceso? Pídelo a la administración.</p>
      </div>
    </main>
  )
}
