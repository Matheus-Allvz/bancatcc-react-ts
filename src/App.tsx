import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { RotaProtegida } from './components/RotaProtegida'
import { useAuth } from './context/authContexto'
import { useNaoLidas } from './context/useNaoLidas'
import type { PerfilUsuario } from './models'
import AcessoNegado from './pages/AcessoNegado'
import AgendaBancas from './pages/AgendaBancas'
import Alunos from './pages/Alunos'
import AprovacaoPdf from './pages/AprovacaoPdf'
import AtaBanca from './pages/AtaBanca'
import AvaliacaoBanca from './pages/AvaliacaoBanca'
import CadastrarTcc from './pages/CadastrarTcc'
import Cursos from './pages/Cursos'
import DetalheTcc from './pages/DetalheTcc'
import Disponibilidade from './pages/Disponibilidade'
import EnvioPdf from './pages/EnvioPdf'
import Login from './pages/Login'
import MinhasBancas from './pages/MinhasBancas'
import NaoEncontrada from './pages/NaoEncontrada'
import Notificacoes from './pages/Notificacoes'
import Orientacoes from './pages/Orientacoes'
import PainelAluno from './pages/PainelAluno'
import PainelCoordenador from './pages/PainelCoordenador'
import PainelProfessor from './pages/PainelProfessor'
import Periodos from './pages/Periodos'
import Professores from './pages/Professores'
import Salas from './pages/Salas'
import SolicitarBanca from './pages/SolicitarBanca'

const PAINEL: Record<PerfilUsuario, string> = {
  ALUNO: '/aluno',
  PROFESSOR: '/professor',
  COORDENADOR: '/coordenador',
}

/** Página de área logada: só para os perfis dados, dentro do Layout (Navbar + menu). */
function Privada({ perfis, children }: { perfis: PerfilUsuario[]; children: ReactNode }) {
  const { usuario, sair } = useAuth()
  const naoLidas = useNaoLidas(usuario?.usuarioId)
  return (
    <RotaProtegida perfis={perfis}>
      {usuario && (
        <Layout usuario={usuario} onSair={sair} naoLidas={naoLidas}>
          {children}
        </Layout>
      )}
    </RotaProtegida>
  )
}

/** "/" leva ao painel do perfil logado ou ao login. */
function Inicio() {
  const { usuario } = useAuth()
  return <Navigate to={usuario ? PAINEL[usuario.perfil] : '/login'} replace />
}

const ALUNO: PerfilUsuario[] = ['ALUNO']
const PROFESSOR: PerfilUsuario[] = ['PROFESSOR']
const COORDENADOR: PerfilUsuario[] = ['COORDENADOR']
const TODOS: PerfilUsuario[] = ['ALUNO', 'PROFESSOR', 'COORDENADOR']

function App() {
  return (
    <Routes>
      <Route path="/" element={<Inicio />} />
      <Route path="/login" element={<Login />} />

      <Route path="/aluno" element={<Privada perfis={ALUNO}><PainelAluno /></Privada>} />
      <Route path="/aluno/tccs/novo" element={<Privada perfis={ALUNO}><CadastrarTcc /></Privada>} />
      <Route path="/aluno/tccs/:tccId" element={<Privada perfis={ALUNO}><DetalheTcc /></Privada>} />
      <Route path="/aluno/tccs/:tccId/enviar" element={<Privada perfis={ALUNO}><EnvioPdf /></Privada>} />
      <Route path="/aluno/tccs/:tccId/banca" element={<Privada perfis={ALUNO}><SolicitarBanca /></Privada>} />

      <Route path="/professor" element={<Privada perfis={PROFESSOR}><PainelProfessor /></Privada>} />
      <Route path="/professor/orientacoes" element={<Privada perfis={PROFESSOR}><Orientacoes /></Privada>} />
      <Route path="/professor/orientacoes/:tccId" element={<Privada perfis={PROFESSOR}><AprovacaoPdf /></Privada>} />
      <Route path="/professor/bancas" element={<Privada perfis={PROFESSOR}><MinhasBancas /></Privada>} />
      <Route path="/professor/bancas/:bancaId/avaliar" element={<Privada perfis={PROFESSOR}><AvaliacaoBanca /></Privada>} />
      <Route path="/professor/disponibilidade" element={<Privada perfis={PROFESSOR}><Disponibilidade /></Privada>} />

      <Route path="/coordenador" element={<Privada perfis={COORDENADOR}><PainelCoordenador /></Privada>} />
      <Route path="/coordenador/bancas" element={<Privada perfis={COORDENADOR}><AgendaBancas /></Privada>} />
      <Route path="/coordenador/salas" element={<Privada perfis={COORDENADOR}><Salas /></Privada>} />
      <Route path="/coordenador/periodos" element={<Privada perfis={COORDENADOR}><Periodos /></Privada>} />
      <Route path="/coordenador/professores" element={<Privada perfis={COORDENADOR}><Professores /></Privada>} />
      <Route path="/coordenador/cursos" element={<Privada perfis={COORDENADOR}><Cursos /></Privada>} />
      <Route path="/coordenador/alunos" element={<Privada perfis={COORDENADOR}><Alunos /></Privada>} />

      <Route path="/notificacoes" element={<Privada perfis={TODOS}><Notificacoes /></Privada>} />
      {/* A ata é do coordenador e dos membros da banca (professores); a página confere se é membro. */}
      <Route path="/bancas/:bancaId/ata" element={<Privada perfis={['COORDENADOR', 'PROFESSOR']}><AtaBanca /></Privada>} />

      <Route path="/acesso-negado" element={<AcessoNegado />} />
      <Route path="*" element={<NaoEncontrada />} />
    </Routes>
  )
}

export default App
