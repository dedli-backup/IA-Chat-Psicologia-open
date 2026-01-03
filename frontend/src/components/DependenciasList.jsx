import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dependenciaService } from '../services/api';
import PageLayout from './layout/PageLayout';
import LoadingSpinner from './common/LoadingSpinner';
import ErrorMessage from './common/ErrorMessage';
import Button from './common/Button';

const DependenciasList = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  
  const [dependencias, setDependencias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    tipo: 'all',
    activo: 'all',
    search: ''
  });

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


  // Cargar dependencias desde el backend
  const loadDependencias = async () => {
    try {
      setLoading(true);
      const params = {
        ...(filters.tipo !== 'all' && { tipo: filters.tipo }),
        ...(filters.activo !== 'all' && { activo: filters.activo }),
      };

      const response = await dependenciaService.getDependencias(params);
      setDependencias(response.dependencias);
      setError('');
    } catch (err) {
      console.error('Error cargando dependencias:', err);
      setError('Error al cargar dependencias');
      if (err.response?.status === 401) {
        logout();
      }
    } finally {
      setLoading(false);
    }
  };

  // Cargar dependencias al montar el componente y cuando cambian filtros server-side
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadDependencias();
    }, 200);

    return () => clearTimeout(timeoutId);
  }, [filters.tipo, filters.activo]); // Solo filtros que requieren llamada al servidor

  // Filtrar dependencias localmente
  const filteredDependencias = dependencias.filter(dep => {
    const matchesSearch = !filters.search || 
      dep.nombre.toLowerCase().includes(filters.search.toLowerCase()) ||
      (dep.descripcion && dep.descripcion.toLowerCase().includes(filters.search.toLowerCase()));
    
    return matchesSearch;
  });

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const handleDeleteDependencia = async (dependenciaId, dependenciaNombre, usuariosCount) => {
    if (usuariosCount > 0) {
      alert(`No se puede eliminar "${dependenciaNombre}" porque tiene ${usuariosCount} usuario(s) asignado(s)`);
      return;
    }

    if (!window.confirm(`¿Estás seguro de que quieres eliminar la dependencia "${dependenciaNombre}"?`)) {
      return;
    }

    try {
      await dependenciaService.deleteDependencia(dependenciaId);
      setDependencias(dependencias.filter(dep => dep.id !== dependenciaId));
      alert('Dependencia eliminada exitosamente');
    } catch (err) {
      console.error('Error eliminando dependencia:', err);
      alert('Error al eliminar dependencia: ' + (err.response?.data?.error || 'Error desconocido'));
    }
  };

  const getTipoLabel = (tipo) => {
    const tipos = {
      'facultad': 'Facultad',
      'departamento': 'Departamento',
      'centro': 'Centro',
      'direccion': 'Dirección',
      'instituto': 'Instituto',
      'empresa': 'Empresa',
      'otro': 'Otro'
    };
    return tipos[tipo] || tipo;
  };

  const getTipoBadgeClass = (tipo) => {
    const classes = {
      'facultad': 'bg-blue-100 text-blue-800',
      'departamento': 'bg-green-100 text-green-800',
      'centro': 'bg-purple-100 text-purple-800',
      'direccion': 'bg-orange-100 text-orange-800',
      'instituto': 'bg-indigo-100 text-indigo-800',
      'empresa': 'bg-gray-100 text-gray-800',
      'otro': 'bg-yellow-100 text-yellow-800'
    };
    return classes[tipo] || 'bg-gray-100 text-gray-800';
  };

  const headerProps = {
    title: "Gestión de Dependencias",
    subtitle: "Administrar y organizar dependencias del sistema",
    backTo: "/dashboard",
    children: (
      <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
        <span className="text-white font-bold text-lg">🏢</span>
      </div>
    )
  };

  if (loading) return <LoadingSpinner />;

  return (
    <PageLayout headerProps={headerProps}>
      <div className="space-y-6">
        
        {/* Botón Crear Dependencia */}
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-900">Lista de Dependencias</h2>
          <Button
            onClick={() => navigate('/dependencias/create')}
            variant="primary"
          >
            + Crear Nueva Dependencia
          </Button>
        </div>

        {/* Error Message */}
        {error && (
          <ErrorMessage>
            {error}
            <button 
              onClick={loadDependencias}
              className="ml-auto text-red-600 hover:text-red-800 underline"
            >
              Reintentar
            </button>
          </ErrorMessage>
        )}

          {/* Filtros */}
          <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200 mb-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Filtros</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Búsqueda */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Buscar
                </label>
                <input
                  type="text"
                  placeholder="Buscar por nombre o descripción..."
                  value={filters.search}
                  onChange={(e) => handleFilterChange('search', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Filtro por tipo */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo
                </label>
                <select
                  value={filters.tipo}
                  onChange={(e) => handleFilterChange('tipo', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">Todos</option>
                  <option value="facultad">Facultad</option>
                  <option value="departamento">Departamento</option>
                  <option value="centro">Centro</option>
                  <option value="direccion">Dirección</option>
                  <option value="instituto">Instituto</option>
                  <option value="empresa">Empresa</option>
                  <option value="otro">Otro</option>
                </select>
              </div>

              {/* Filtro por estado */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Estado
                </label>
                <select
                  value={filters.activo}
                  onChange={(e) => handleFilterChange('activo', e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="all">Todos</option>
                  <option value="true">Activos</option>
                  <option value="false">Inactivos</option>
                </select>
              </div>
            </div>
          </div>

          {/* Lista de Dependencias */}
          <div className="bg-white rounded-lg shadow-sm border border-gray-200">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <h3 className="text-lg font-medium text-gray-900">
                Lista de Dependencias ({filteredDependencias.length})
              </h3>
              {loading && (
                <div className="flex items-center text-blue-600">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                  Cargando...
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Dependencia
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tipo
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Usuarios Asignados
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Estado
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredDependencias.map((dependencia) => (
                    <tr key={dependencia.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {dependencia.nombre}
                          </div>
                          {dependencia.descripcion && (
                            <div className="text-sm text-gray-500 max-w-md truncate" title={dependencia.descripcion}>
                              {dependencia.descripcion}
                            </div>
                          )}
                          <div className="text-xs text-gray-400">
                            Creada: {formatDate(dependencia.created_at)}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getTipoBadgeClass(dependencia.tipo)}`}>
                          {getTipoLabel(dependencia.tipo)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div className="flex items-center">
                          <span className="font-medium text-blue-600">
                            {dependencia._count?.usuarios || 0}
                          </span>
                          <span className="ml-1">usuario(s)</span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          dependencia.activo 
                            ? 'bg-green-100 text-green-800' 
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {dependencia.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <Button 
                            variant="secondary"
                            onClick={() => navigate(`/dependencias/edit/${dependencia.id}`)}
                          >
                            Editar
                          </Button>
                          <Button 
                            variant="danger"
                            onClick={() => handleDeleteDependencia(
                              dependencia.id, 
                              dependencia.nombre,
                              dependencia._count?.usuarios || 0
                            )}
                          >
                            Eliminar
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredDependencias.length === 0 && !loading && (
                <div className="text-center py-8">
                  <p className="text-gray-500">
                    {dependencias.length === 0 ? 'No hay dependencias registradas.' : 'No se encontraron dependencias con los filtros aplicados.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </PageLayout>
    );
  };

  export default DependenciasList;