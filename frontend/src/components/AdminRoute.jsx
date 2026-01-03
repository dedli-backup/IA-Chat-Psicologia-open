import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const AdminRoute = ({ children }) => {
  const { user, loading, isAdmin } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-psico-gris-claro flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-psico-azul-principal mx-auto mb-4"></div>
          <p className="text-psico-gris-medio">Verificando permisos...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin()) {
    return (
      <div className="min-h-screen bg-psico-gris-claro flex items-center justify-center">
        <div className="text-center">
          <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-5xl">🚫</span>
          </div>
          <h2 className="text-2xl font-bold text-psico-gris-oscuro mb-4">
            Acceso Denegado
          </h2>
          <p className="text-psico-gris-medio mb-6">
            No tienes permisos para acceder a esta sección.
          </p>
          <button 
            onClick={() => window.history.back()}
            className="btn-primary"
          >
            ← Volver
          </button>
        </div>
      </div>
    );
  }

  return children;
};

export default AdminRoute;