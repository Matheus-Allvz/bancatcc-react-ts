import { Link } from 'react-router-dom'
import { EstadoVazio } from '../components/EstadoVazio'
import { useAuth } from '../context/authContexto'

const PAINEL = { ALUNO: '/aluno', PROFESSOR: '/professor', COORDENADOR: '/coordenador' }

export default function AcessoNegado() {
  const { usuario } = useAuth()
  const destino = usuario ? PAINEL[usuario.perfil] : '/login'

  return (
    <div className="container py-5">
      <EstadoVazio
        icone="bi-lock"
        mensagem="Você não tem acesso a esta tela."
        acao={
          <Link className="btn btn-primary" to={destino}>
            {usuario ? 'Ir para o meu painel' : 'Ir para o login'}
          </Link>
        }
      />
    </div>
  )
}
