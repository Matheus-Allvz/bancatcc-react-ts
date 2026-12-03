import { Link } from 'react-router-dom'
import { EstadoVazio } from '../components/EstadoVazio'

export default function NaoEncontrada() {
  return (
    <div className="container py-5">
      <EstadoVazio
        icone="bi-question-circle"
        mensagem="Página não encontrada."
        acao={
          <Link className="btn btn-primary" to="/">
            Voltar ao início
          </Link>
        }
      />
    </div>
  )
}
