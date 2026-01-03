import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { userService } from '../services/api';
import PageLayout from './layout/PageLayout';
import Button from './common/Button';

const UsersList = () => {
  const navigate = useNavigate();
  const { logout, isAdmin } = useAuth();
  
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0
  });

  const [filters, setFilters] = useState({
    tipo: 'all',
    activo: 'all',
    search: ''
  });

  const handleError = (error, action = 'realizar la operación') => {
    console.error(`Error al ${action}:`, error);
    
    if (error.response?.status === 429) {
      setError(`Demasiadas peticiones. Por favor, espera unos segundos antes de intentar ${action} nuevamente.`);
    } else if (error.response?.status >= 500) {
      setError(`Error del servidor. Por favor, intenta ${action} más tarde.`);
    } else {
      setError(`Error al ${action}. Por favor, verifica tu conexión e intenta de nuevo.`);
    }
  };

  // Cargar usuarios desde el backend
  const loadUsers = async () => {
    try {
      setLoading(true);
      const params = {
        page: pagination.page,
        limit: pagination.limit,
        ...(filters.tipo !== 'all' && { tipo: filters.tipo }),
        ...(filters.activo !== 'all' && { activo: filters.activo }),
        ...(filters.search && { search: filters.search })
      };

      const response = await userService.getUsers(params);
      setUsers(response.usuarios);
      setPagination(response.pagination);
      setError('');
    } catch (err) {
      console.error('Error cargando usuarios:', err);
      setError('Error al cargar usuarios');
      if (err.response?.status === 401) {
        logout();
      }
    } finally {
      setLoading(false);
    }
  };

  // Cargar usuarios al montar el componente
  useEffect(() => {
    loadUsers();
  }, [pagination.page, pagination.limit]);

  // Aplicar filtros con debounce
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setPagination(prev => ({ ...prev, page: 1 }));
      loadUsers();
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [filters]);

  // Filtrar usuarios localmente para mejor UX
  const filteredUsers = users.filter(user => {
    const matchesTipo = filters.tipo === 'all' || user.tipo_usuario.nombre === filters.tipo;
    const matchesActivo = filters.activo === 'all' || user.activo.toString() === filters.activo;
    const matchesSearch = !filters.search || 
      user.nombre.toLowerCase().includes(filters.search.toLowerCase()) ||
      user.email.toLowerCase().includes(filters.search.toLowerCase()) ||
      (user.dependencia && user.dependencia.nombre.toLowerCase().includes(filters.search.toLowerCase()));
    
    return matchesTipo && matchesActivo && matchesSearch;
  });

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`¿Estás seguro de que quieres eliminar al usuario "${userName}"?`)) {
      return;
    }

    try {
      await userService.deleteUser(userId);
      setUsers(users.filter(user => user.id !== userId));
      alert('Usuario eliminado exitosamente');
    } catch (err) {
      console.error('Error eliminando usuario:', err);
      alert('Error al eliminar usuario: ' + (err.response?.data?.error || 'Error desconocido'));
    }
  };

  const handlePageChange = (newPage) => {
    setPagination(prev => ({ ...prev, page: newPage }));
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Fecha no disponible';
    try {
      return new Date(dateString).toLocaleDateString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch (error) {
      return 'Fecha inválida';
    }
  };

  const headerProps = {
    title: "Gestión de Usuarios",
    backTo: "/dashboard",
    backLabel: "Volver al Dashboard",
    showUserInfo: true
  };

  return (
    <PageLayout headerProps={headerProps}>
      {/* Botones de Crear Usuario */}
      <div className="mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <Button
            onClick={() => navigate('/users/create')}
            variant="primary"
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            }
          >
            Crear Nuevo Usuario
          </Button>
          <Button
            onClick={() => navigate('/bulk-user-upload')}
            variant="especial"
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            }
          >
            Carga Masiva CSV
          </Button>
        </div>
      </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
              <div className="flex items-center">
                <span className="mr-2">⚠️</span>
                {error}
                <button 
                  onClick={loadUsers}
                  className="ml-auto text-red-600 hover:text-red-800 underline"
                >
                  Reintentar
                </button>
              </div>
            </div>
          )}

          {/* Filtros */}
          <div className="card-psico mb-6">
            <h3 className="text-lg font-medium text-psico-gris-oscuro mb-4">Filtros</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Búsqueda */}
              <div>
                <label className="block text-sm font-medium text-psico-gris-oscuro mb-1">
                  Buscar
                </label>
                <input
                  type="text"
                  placeholder="Buscar por nombre, email o dependencia..."
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  className="input-field"
                />
              </div>

              {/* Filtro por tipo */}
              <div>
                <label className="block text-sm font-medium text-psico-gris-oscuro mb-1">
                  Tipo de Usuario
                </label>
                <select
                  value={filters.tipo}
                  onChange={(e) => handleFilterChange('tipo', e.target.value)}
                  className="input-field"
                >
                  <option value="all">Todos</option>
                  <option value="admin">Administrador</option>
                  <option value="alumno">Alumno</option>
                  <option value="maestro">Maestro</option>
                  <option value="cliente">Cliente</option>
                </select>
              </div>

              {/* Filtro por estado */}
              <div>
                <label className="block text-sm font-medium text-psico-gris-oscuro mb-1">
                  Estado
                </label>
                <select
                  value={filters.activo}
                  onChange={(e) => handleFilterChange('activo', e.target.value)}
                  className="input-field"
                >
                  <option value="all">Todos</option>
                  <option value="true">Activos</option>
                  <option value="false">Inactivos</option>
                </select>
              </div>
            </div>
          </div>

          {/* Tabla de Usuarios */}
          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium text-psico-gris-oscuro">
                Lista de Usuarios ({pagination.total} total)
              </h3>
              {loading && (
                <div className="flex items-center text-psico-azul-principal">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-psico-azul-principal mr-2"></div>
                  Cargando...
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-psico-gris-medio uppercase tracking-wider">
                      Usuario
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-psico-gris-medio uppercase tracking-wider">
                      Tipo
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-psico-gris-medio uppercase tracking-wider">
                      Grupo
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-psico-gris-medio uppercase tracking-wider">
                      Dependencia
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-psico-gris-medio uppercase tracking-wider">
                      Estado
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-psico-gris-medio uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredUsers.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-psico-gris-oscuro">
                            {user.nombre}
                          </div>
                          <div className="text-sm text-psico-gris-medio">
                            {user.email}
                          </div>
                          <div className="text-xs text-gray-400">
                            Registrado: {formatDate(user.created_at)}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full badge-${user.tipo_usuario.nombre}`}>
                          {user.tipo_usuario.nombre}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-psico-gris-medio">
                        {(user.tipo_usuario.nombre.toLowerCase() === 'estudiante' || user.tipo_usuario.nombre.toLowerCase() === 'alumno') ? (
                          user.semestre && user.grupo ? (
                            <div className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                              🎓 {user.semestre}{user.grupo}
                            </div>
                          ) : user.semestre ? (
                            <div className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                              📚 {user.semestre}° sem
                            </div>
                          ) : user.grupo ? (
                            <div className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
                              👥 Grupo {user.grupo}
                            </div>
                          ) : (
                            <span className="text-gray-400 italic text-xs">Sin grupo</span>
                          )
                        ) : (
                          <span className="text-gray-400 italic text-xs">N/A</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-psico-gris-medio">
                        {user.dependencia ? (
                          <div className="max-w-32 truncate" title={user.dependencia.nombre}>
                            {user.dependencia.nombre}
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">Sin dependencia</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          user.activo 
                            ? 'badge-activo' 
                            : 'badge-inactivo'
                        }`}>
                          {user.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <Button 
                            variant="secondary"
                            onClick={() => navigate(`/users/edit/${user.id}`)}
                          >
                            Editar
                          </Button>
                          {isAdmin() && (
                            <Button 
                              variant="outline"
                              onClick={() => navigate(`/users/${user.id}/chats`)}
                              title="Ver conversaciones del usuario"
                              icon="💬"
                            >
                              Ver Chats
                            </Button>
                          )}
                          {user.tipo_usuario.nombre !== 'admin' && (
                            <Button 
                              variant="danger"
                              onClick={() => handleDeleteUser(user.id, user.nombre)}
                            >
                              Eliminar
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredUsers.length === 0 && !loading && (
                <div className="text-center py-8">
                  <p className="text-psico-gris-medio">
                    {users.length === 0 ? 'No hay usuarios registrados.' : 'No se encontraron usuarios con los filtros aplicados.'}
                  </p>
                </div>
              )}
            </div>

            {/* Paginación mejorada */}
            {pagination.pages > 1 && (
              <div className="bg-white px-6 py-4 flex items-center justify-between border-t border-gray-200 sm:px-8">
                {/* Paginación móvil */}
                <div className="flex flex-1 justify-between sm:hidden">
                  <Button
                    onClick={() => handlePageChange(pagination.page - 1)}
                    disabled={pagination.page === 1}
                    variant="outline"
                    size="md"
                    className="px-6 py-3"
                    icon={
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                      </svg>
                    }
                  >
                    Anterior
                  </Button>
                  <Button
                    onClick={() => handlePageChange(pagination.page + 1)}
                    disabled={pagination.page === pagination.pages}
                    variant="outline"
                    size="md"
                    className="px-6 py-3"
                    icon={
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    }
                  >
                    Siguiente
                  </Button>
                </div>

                {/* Paginación desktop mejorada */}
                <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                  <div className="flex items-center space-x-2">
                    <p className="text-sm text-psico-gris-medio">
                      Mostrando{' '}
                      <span className="font-semibold text-psico-gris-oscuro">
                        {((pagination.page - 1) * pagination.limit) + 1}
                      </span>
                      {' '}-{' '}
                      <span className="font-semibold text-psico-gris-oscuro">
                        {Math.min(pagination.page * pagination.limit, pagination.total)}
                      </span>
                      {' '}de{' '}
                      <span className="font-semibold text-psico-azul-principal">
                        {pagination.total}
                      </span>
                      {' '}usuarios
                    </p>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    {/* Botón Anterior */}
                    <Button
                      onClick={() => handlePageChange(pagination.page - 1)}
                      disabled={pagination.page === 1}
                      variant="outline"
                      size="md"
                      className="px-4 py-2 min-w-[100px]"
                      icon={
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                      }
                    >
                      Anterior
                    </Button>
                    
                    {/* Números de página mejorados */}
                    <div className="flex items-center space-x-1">
                      {Array.from({ length: Math.min(5, pagination.pages) }, (_, i) => {
                        const pageNum = i + 1;
                        return (
                          <button
                            key={pageNum}
                            onClick={() => handlePageChange(pageNum)}
                            className={`
                              min-w-[44px] h-11 px-3 py-2 text-sm font-medium rounded-lg border transition-all duration-200
                              ${pageNum === pagination.page
                                ? 'bg-psico-azul-principal text-white border-psico-azul-principal shadow-md transform scale-105' 
                                : 'bg-white text-psico-gris-oscuro border-gray-300 hover:bg-psico-azul-suave hover:border-psico-azul-claro hover:text-psico-azul-principal'
                              }
                            `}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                    </div>
                    
                    {/* Botón Siguiente */}
                    <Button
                      onClick={() => handlePageChange(pagination.page + 1)}
                      disabled={pagination.page === pagination.pages}
                      variant="outline"
                      size="md"
                      className="px-4 py-2 min-w-[100px]"
                      icon={
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      }
                    >
                      Siguiente
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
    </PageLayout>
  );
};

export default UsersList;