import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { Input } from '../components/Input'
import { useAuth } from '../context/authContexto'
import type { PerfilUsuario } from '../models'
import { RegraError } from '../services/erros'

const PAINEL: Record<PerfilUsuario, string> = {
  ALUNO: '/aluno',
  PROFESSOR: '/professor',
  COORDENADOR: '/coordenador',
}

export default function Login() {
  const { usuario, entrar } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erroEmail, setErroEmail] = useState('')
  const [erroSenha, setErroSenha] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [entrando, setEntrando] = useState(false)

  // Quem já está logado vai direto para o painel do perfil.
  if (usuario) return <Navigate to={PAINEL[usuario.perfil]} replace />

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setMensagem('')

    const novoErroEmail = email.trim() === '' ? 'Informe o e-mail.' : ''
    const novoErroSenha = senha === '' ? 'Informe a senha.' : ''
    setErroEmail(novoErroEmail)
    setErroSenha(novoErroSenha)
    if (novoErroEmail || novoErroSenha) return

    setEntrando(true)
    try {
      const sessao = await entrar(email, senha)
      navigate(PAINEL[sessao.perfil], { replace: true })
    } catch (erro) {
      if (erro instanceof RegraError && erro.message === 'Usuário inativo.') {
        setMensagem('Seu acesso está desativado. Procure o coordenador.')
      } else if (erro instanceof RegraError) {
        setMensagem('E-mail ou senha incorretos.')
      } else {
        setMensagem('Não foi possível entrar agora. Tente de novo.')
      }
      setEntrando(false)
    }
  }

  return (
    <main className="container py-5">
      <div className="row justify-content-center">
        <div className="col-12 col-sm-8 col-md-5 col-lg-4">
          <div className="card">
            <div className="card-body p-4">
              <h1 className="h3 mb-1">BancaTCC</h1>
              <p className="text-secondary">Entre para continuar</p>

              {mensagem && <Alert variante="danger">{mensagem}</Alert>}

              <form onSubmit={enviar} noValidate>
                <Input
                  rotulo="E-mail"
                  nome="email"
                  tipo="email"
                  valor={email}
                  onChange={setEmail}
                  erro={erroEmail}
                  obrigatorio
                  desabilitado={entrando}
                />
                <Input
                  rotulo="Senha"
                  nome="senha"
                  tipo="password"
                  valor={senha}
                  onChange={setSenha}
                  erro={erroSenha}
                  obrigatorio
                  desabilitado={entrando}
                />
                <div className="d-grid">
                  <Button tipo="submit" carregando={entrando}>
                    {entrando ? 'Entrando…' : 'Entrar'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}
