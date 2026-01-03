import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import PageLayout from './layout/PageLayout';
import Card from './common/Card';
import Button from './common/Button';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const headerProps = {
    title: "Sistema de PsicologÍA",
    subtitle: "Facultad de Psicología UANL - Dashboard",
    children: (
      <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
        <span className="text-white font-bold text-lg">🧠</span>
      </div>
    )
  };

  const renderUserTypeSpecificContent = () => {
    switch (user?.tipo_usuario?.nombre) {
      case 'alumno':
        return null;

      case 'maestro':
        return null;

      case 'cliente':
        return null;

      default:
        return null;
    }
  };

  return (
    <PageLayout headerProps={headerProps}>
      {/* Welcome Message */}
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-psico-gris-oscuro mb-2">
          ¡Bienvenido, {user?.nombre}!
        </h2>
        <p className="text-psico-gris-medio">
          Accede a todas las funcionalidades del sistema de psicología
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Card de Usuario */}
        <Card title="Mi Perfil" icon="👤" variant="psico">
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-psico-gris-medio">Nombre:</span>
              <span className="font-medium text-psico-gris-oscuro">{user?.nombre}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-psico-gris-medio">Email:</span>
              <span className="font-medium text-psico-gris-oscuro text-sm">{user?.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-psico-gris-medio">Tipo:</span>
              <span className="font-medium text-psico-azul-principal capitalize">
                {user?.tipo_usuario?.nombre}
              </span>
            </div>
            {user?.tipo_usuario?.nombre === 'alumno' && (user?.semestre || user?.grupo) && (
              <div className="flex justify-between">
                <span className="text-psico-gris-medio">Grupo:</span>
                <span className="font-medium text-psico-azul-principal">
                  {user?.semestre && user?.grupo ? `${user.semestre}${user.grupo}` : 
                   user?.semestre ? `${user.semestre}° sem` : 
                   user?.grupo ? `Grupo ${user.grupo}` : ''}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-psico-gris-medio">Estado:</span>
              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                user?.activo ? 'badge-activo' : 'badge-inactivo'
              }`}>
                {user?.activo ? 'Activo' : 'Inactivo'}
              </span>
            </div>
            {user?.dependencia && (
              <div className="flex justify-between">
                <span className="text-psico-gris-medio">Dependencia:</span>
                <span className="font-medium text-psico-gris-oscuro text-sm">
                  {user.dependencia.nombre}
                </span>
              </div>
            )}
          </div>
        </Card>

        {/* Cards de Gestión (solo admin) */}
        {user?.tipo_usuario?.nombre === 'admin' && (
          <>
            <Card title="Gestión de Usuarios" icon="👥" variant="psico">
              <div className="space-y-3">
                <Button 
                  onClick={() => navigate('/users')}
                  fullWidth
                  icon="📋"
                >
                  Ver Usuarios
                </Button>
                <Button 
                  onClick={() => navigate('/users/create')}
                  variant="especial"
                  fullWidth
                  icon="➕"
                >
                  Crear Usuario
                </Button>
              </div>
              <div className="mt-4 p-3 gradient-psico-suave rounded-lg border border-psico-azul-principal border-opacity-20">
                <p className="text-xs text-psico-azul-principal">
                  💡 <strong>Tip:</strong> Puedes gestionar todos los usuarios del sistema desde aquí
                </p>
              </div>
            </Card>

            <Card title="Gestión de Dependencias" icon="🏢" variant="psico">
              <div className="space-y-3">
                <Button 
                  onClick={() => navigate('/dependencias')}
                  fullWidth
                  icon="🏢"
                >
                  Ver Dependencias
                </Button>
                <Button 
                  onClick={() => navigate('/dependencias/create')}
                  variant="apoyo"
                  fullWidth
                  icon="➕"
                >
                  Crear Dependencia
                </Button>
              </div>
              <div className="mt-4 p-3 gradient-psico-suave rounded-lg border border-psico-azul-principal border-opacity-20">
                <p className="text-xs text-psico-azul-principal">
                  💡 <strong>Tip:</strong> Organiza mejor la información de usuarios con dependencias específicas
                </p>
              </div>
            </Card>

            <Card title="Gestión de Agentes IA" icon="🤖" variant="psico">
              <div className="space-y-3">
                <Button 
                  onClick={() => navigate('/agentes')}
                  variant="especial"
                  fullWidth
                  icon="🤖"
                >
                  Gestionar Agentes IA
                </Button>
              </div>
              <div className="mt-4 p-3 gradient-psico-suave rounded-lg border border-psico-azul-principal border-opacity-20">
                <p className="text-xs text-psico-azul-principal">
                  💡 <strong>Tip:</strong> Crea agentes especializados y asígnalos a usuarios específicos
                </p>
              </div>
            </Card>

            <Card title="Gestión de Tokens" icon="🪙" variant="psico">
              <div className="space-y-3">
                <Button 
                  onClick={() => navigate('/tokens')}
                  variant="especial"
                  fullWidth
                  icon="🪙"
                >
                  Gestionar Tokens
                </Button>
              </div>
              <div className="mt-4 p-3 gradient-psico-suave rounded-lg border border-psico-azul-principal border-opacity-20">
                <p className="text-xs text-psico-azul-principal">
                  💡 <strong>Tip:</strong> Monitorea tu uso de tokens y configura límites (admin)
                </p>
              </div>
            </Card>

          </>
        )}

        {/* Card de Chat (para todos) */}
        <Card title="Chat con IA Psicológica" icon="🤖" variant="psico">
          <div className="space-y-3">
            <Button 
              onClick={() => navigate('/chat')}
              fullWidth
              icon="💬"
              variant="especial"
            >
              Iniciar Chat
            </Button>
            <div className="p-3 gradient-psico-suave rounded-lg border border-psico-azul-principal border-opacity-20">
              <p className="text-sm text-psico-azul-principal">
                💬 <strong>Chat inteligente:</strong> Conversaciones con historial y múltiples agentes especializados
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Contenido específico por tipo de usuario */}
      <div className="mt-8">
        {renderUserTypeSpecificContent()}
      </div>
    </PageLayout>
  );
};

export default Dashboard;