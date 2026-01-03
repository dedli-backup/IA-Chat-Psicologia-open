import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { userService, dependenciaService, agentService } from '../services/api';

const EditUser = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { logout } = useAuth();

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

  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    dependencia_id: '', // Cambio: usar dependencia_id
    semestre: '', // Nuevo: para estudiantes
    grupo: '', // Nuevo: para estudiantes
    activo: true,
    agentes_asignados: [] // Nuevo: para manejar agentes asignados
  });

  const [originalData, setOriginalData] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadingUser, setLoadingUser] = useState(true);
  const [user, setUser] = useState(null);
  const [dependencias, setDependencias] = useState([]); // Nuevo: lista de dependencias
  const [agentes, setAgentes] = useState([]); // Nuevo: lista de agentes disponibles

  // Cargar datos del usuario, dependencias y agentes
  useEffect(() => {
    const loadUserDependenciasAgentes = async () => {
      try {
        const [userResponse, dependenciasResponse, agentesResponse] = await Promise.all([
          userService.getUserById(id),
          dependenciaService.getDependencias({ activo: 'true' }),
          agentService.getAgentes()
        ]);
        
        const userData = userResponse.usuario;
        setUser(userData);
        setDependencias(dependenciasResponse.dependencias);
        setAgentes(agentesResponse.agentes || []);
        
        // Obtener IDs de agentes asignados
        const agentesAsignados = userData.agentes_asignados?.filter(ua => ua.activo).map(ua => ua.agente_id) || [];
        
        const formDataToSet = {
          nombre: userData.nombre || '',
          email: userData.email || '',
          dependencia_id: userData.dependencia_id?.toString() || '', // Cambio: usar dependencia_id
          semestre: userData.semestre?.toString() || '', // Nuevo: cargar semestre
          grupo: userData.grupo || '', // Nuevo: cargar grupo
          activo: userData.activo,
          agentes_asignados: agentesAsignados // Nuevo: cargar agentes asignados
        };
        
        setFormData(formDataToSet);
        setOriginalData(formDataToSet);
        
      } catch (error) {
        console.error('Error cargando datos:', error);
        if (error.response?.status === 404) {
          alert('Usuario no encontrado');
          navigate('/users');
        } else if (error.response?.status === 401) {
          logout();
        } else {
          alert('Error al cargar datos del usuario');
        }
      } finally {
        setLoadingUser(false);
      }
    };

    if (id) {
      loadUserDependenciasAgentes();
    }
  }, [id, navigate, logout]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    
    // Limpiar error del campo cuando el usuario empiece a escribir
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  // Manejar selección de agentes con checkbox
  const handleAgenteToggle = (agenteId) => {
    setFormData(prev => ({
      ...prev,
      agentes_asignados: prev.agentes_asignados.includes(agenteId)
        ? prev.agentes_asignados.filter(id => id !== agenteId)
        : [...prev.agentes_asignados, agenteId]
    }));
  };

  const validateForm = () => {
    const newErrors = {};

    // Validaciones básicas
    if (!formData.nombre.trim()) newErrors.nombre = 'El nombre es requerido';
    if (!formData.email.trim()) newErrors.email = 'El email es requerido';

    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    // Validaciones específicas para estudiantes
    if (user?.tipo_usuario && (user.tipo_usuario.nombre.toLowerCase() === 'estudiante' || user.tipo_usuario.nombre.toLowerCase() === 'alumno')) {
      if (formData.semestre) {
        const semestreNum = parseInt(formData.semestre);
        if (isNaN(semestreNum) || semestreNum < 1 || semestreNum > 12) {
          newErrors.semestre = 'El semestre debe ser un número entre 1 y 12';
        }
      }

      if (formData.grupo && !/^[A-Z]$/i.test(formData.grupo)) {
        newErrors.grupo = 'El grupo debe ser una sola letra (A, B, C, etc.)';
      }
    }

    return newErrors;
  };

  const hasChanges = () => {
    return JSON.stringify(formData) !== JSON.stringify(originalData);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    if (!hasChanges()) {
      alert('No hay cambios para guardar');
      return;
    }

    setLoading(true);
    
    try {
      // Preparar datos para enviar (solo los que cambiaron)
      const userData = {};
      Object.keys(formData).forEach(key => {
        if (formData[key] !== originalData[key]) {
          if (key === 'dependencia_id') {
            userData[key] = formData[key] ? parseInt(formData[key]) : null;
          } else if (key === 'semestre') {
            userData[key] = formData[key] ? parseInt(formData[key]) : null;
          } else if (key === 'grupo') {
            userData[key] = formData[key] ? formData[key].toUpperCase() : null;
          } else if (key === 'email') {
            userData[key] = formData[key].toLowerCase().trim();
          } else if (key === 'agentes_asignados') {
            userData[key] = formData[key]; // Enviar directamente los IDs
          } else if (typeof formData[key] === 'string') {
            userData[key] = formData[key].trim();
          } else {
            userData[key] = formData[key];
          }
        }
      });

      const response = await userService.updateUser(id, userData);
      
      alert(`Usuario "${response.usuario.nombre}" actualizado exitosamente`);
      navigate('/users');
      
    } catch (error) {
      console.error('Error actualizando usuario:', error);
      
      if (error.response?.data?.error) {
        setErrors({ general: error.response.data.error });
      } else {
        setErrors({ general: 'Error al actualizar usuario. Intenta nuevamente.' });
      }
      
      if (error.response?.status === 401) {
        logout();
      }
    } finally {
      setLoading(false);
    }
  };

  const renderTypeSpecificFields = () => {
    // No type-specific fields needed since we only use database fields
    return null;
  };

  const shouldShowAgeGender = false;

  if (loadingUser) {
    return (
      <div className="min-h-screen bg-psico-gris-claro flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-psico-azul-principal mx-auto mb-4"></div>
          <p className="text-psico-gris-medio">Cargando datos del usuario...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-psico-gris-claro flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-psico-gris-oscuro mb-4">Usuario no encontrado</h2>
          <button 
            onClick={() => navigate('/users')}
            className="btn-primary"
          >
            Volver a la lista
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-psico-gris-claro">
      {/* Header */}
      <header className="header-psico-principal">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/users')}
                className="link-psico text-blue-100 hover:text-white"
              >
                ← Volver a Usuarios
              </button>
              <h1 className="text-2xl font-bold text-white">
                Editar Usuario: {user.nombre}
              </h1>
            </div>
            <button
              onClick={logout}
              className="bg-white bg-opacity-20 hover:bg-opacity-30 text-white font-medium py-2 px-4 rounded-md transition-all duration-200"
            >
              Cerrar Sesión
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          
          {/* Información del Usuario */}
          <div className="card mb-6">
            <h3 className="text-lg font-medium text-psico-gris-oscuro mb-4">
              Información del Usuario
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-psico-azul-suave rounded-lg">
              <div>
                <p className="text-sm text-psico-gris-medio">ID:</p>
                <p className="font-medium text-psico-gris-oscuro">{user.id}</p>
              </div>
              <div>
                <p className="text-sm text-psico-gris-medio">Tipo:</p>
                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full badge-${user.tipo_usuario.nombre}`}>
                  {user.tipo_usuario.nombre}
                </span>
              </div>
              <div>
                <p className="text-sm text-psico-gris-medio">Fecha de Registro:</p>
                <p className="font-medium text-psico-gris-oscuro">
                   {formatDate(user.created_at)}
                </p>
              </div>
            </div>
          </div>

          <div className="card">
            <form onSubmit={handleSubmit} className="space-y-6">
              
              {/* Error General */}
              {errors.general && (
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
                  <div className="flex items-center">
                    <span className="mr-2">⚠️</span>
                    {errors.general}
                  </div>
                </div>
              )}

              {/* Alerta de cambios */}
              {hasChanges() && (
                <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded-md">
                  <div className="flex items-center">
                    <span className="mr-2">⚠️</span>
                    Tienes cambios sin guardar
                  </div>
                </div>
              )}

              {/* Información Básica */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Información Básica
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nombre Completo *
                    </label>
                    <input
                      type="text"
                      name="nombre"
                      value={formData.nombre}
                      onChange={handleChange}
                      className={`input-field ${errors.nombre ? 'border-red-500' : ''}`}
                      placeholder="Nombre completo del usuario"
                    />
                    {errors.nombre && <p className="text-red-500 text-xs mt-1">{errors.nombre}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Email *
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                      className={`input-field ${errors.email ? 'border-red-500' : ''}`}
                      placeholder="email@ejemplo.com"
                    />
                    {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email}</p>}
                  </div>
                </div>
              </div>

              {/* Dependencia */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Información Institucional
                </h3>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Dependencia
                  </label>
                  <select
                    name="dependencia_id"
                    value={formData.dependencia_id}
                    onChange={handleChange}
                    className="input-field"
                  >
                    <option value="">Seleccionar dependencia (opcional)</option>
                    {dependencias.map(dep => (
                      <option key={dep.id} value={dep.id}>
                        {dep.nombre} ({dep.tipo})
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    Selecciona la dependencia, facultad, departamento o empresa a la que pertenece
                  </p>
                  {user.dependencia && (
                    <p className="text-xs text-psico-azul-principal mt-1">
                      📍 Dependencia actual: <strong>{user.dependencia.nombre}</strong>
                    </p>
                  )}
                </div>
              </div>

              {/* Campos específicos para estudiantes */}
              {user?.tipo_usuario && (user.tipo_usuario.nombre.toLowerCase() === 'estudiante' || user.tipo_usuario.nombre.toLowerCase() === 'alumno') && (
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    🎓 Información Académica
                  </h3>
                  
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center mb-2">
                      <span className="text-blue-600 mr-2">ℹ️</span>
                      <span className="text-sm font-medium text-blue-800">Información de estudiante</span>
                    </div>
                    <p className="text-sm text-blue-700">
                      Los campos de semestre y grupo ayudan a organizar a los estudiantes por grupos académicos.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Semestre
                      </label>
                      <select
                        name="semestre"
                        value={formData.semestre}
                        onChange={handleChange}
                        className={`input-field ${errors.semestre ? 'border-red-500' : ''}`}
                      >
                        <option value="">Sin semestre asignado</option>
                        {[...Array(12)].map((_, i) => (
                          <option key={i + 1} value={i + 1}>
                            {i + 1}° Semestre
                          </option>
                        ))}
                      </select>
                      {errors.semestre && <p className="text-red-500 text-xs mt-1">{errors.semestre}</p>}
                      <p className="text-xs text-gray-500 mt-1">
                        Semestre académico actual del estudiante
                      </p>
                      {user.semestre && (
                        <p className="text-xs text-psico-azul-principal mt-1">
                          📚 Semestre actual: <strong>{user.semestre}°</strong>
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Grupo
                      </label>
                      <select
                        name="grupo"
                        value={formData.grupo}
                        onChange={handleChange}
                        className={`input-field ${errors.grupo ? 'border-red-500' : ''}`}
                      >
                        <option value="">Sin grupo asignado</option>
                        {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(letra => (
                          <option key={letra} value={letra}>
                            Grupo {letra}
                          </option>
                        ))}
                      </select>
                      {errors.grupo && <p className="text-red-500 text-xs mt-1">{errors.grupo}</p>}
                      <p className="text-xs text-gray-500 mt-1">
                        Letra del grupo (A, B, C, etc.)
                      </p>
                      {user.grupo && (
                        <p className="text-xs text-psico-azul-principal mt-1">
                          👥 Grupo actual: <strong>{user.grupo}</strong>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Mostrar grupo actual y nuevo */}
                  <div className="mt-4 space-y-2">
                    {(user.semestre || user.grupo) && (
                      <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
                        <div className="flex items-center mb-2">
                          <span className="text-gray-600 mr-2">📋</span>
                          <span className="text-sm font-medium text-gray-800">Grupo Actual</span>
                        </div>
                        <p className="text-sm text-gray-700">
                          {user.semestre && user.grupo 
                            ? `${user.semestre}${user.grupo} (${user.semestre}° semestre, grupo ${user.grupo})`
                            : user.semestre 
                              ? `${user.semestre}° semestre (sin grupo)`
                              : user.grupo 
                                ? `Grupo ${user.grupo} (sin semestre)`
                                : 'Sin grupo asignado'
                          }
                        </p>
                      </div>
                    )}

                    {(formData.semestre && formData.grupo) && (formData.semestre !== user.semestre?.toString() || formData.grupo !== user.grupo) && (
                      <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-center mb-2">
                          <span className="text-green-600 mr-2">✅</span>
                          <span className="text-sm font-medium text-green-800">Nuevo Grupo</span>
                        </div>
                        <p className="text-sm text-green-700">
                          El estudiante será asignado al grupo {formData.semestre}{formData.grupo} 
                          ({formData.semestre}° semestre, grupo {formData.grupo})
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Información Adicional por Tipo */}
              {renderTypeSpecificFields()}

              {/* Información Personal */}
              {shouldShowAgeGender && (
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Información Personal
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Edad *
                      </label>
                      <input
                        type="number"
                        name="edad"
                        value={formData.edad}
                        onChange={handleChange}
                        className={`input-field ${errors.edad ? 'border-red-500' : ''}`}
                        placeholder="Edad en años"
                        min="16"
                        max="100"
                      />
                      {errors.edad && <p className="text-red-500 text-xs mt-1">{errors.edad}</p>}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Género *
                      </label>
                      <select
                        name="genero"
                        value={formData.genero}
                        onChange={handleChange}
                        className={`input-field ${errors.genero ? 'border-red-500' : ''}`}
                      >
                        <option value="">Seleccionar género</option>
                        <option value="masculino">Masculino</option>
                        <option value="femenino">Femenino</option>
                        <option value="otro">Otro</option>
                        <option value="prefiero_no_decir">Prefiero no decir</option>
                      </select>
                      {errors.genero && <p className="text-red-500 text-xs mt-1">{errors.genero}</p>}
                    </div>
                  </div>
                </div>
              )}

              {/* Estado del Usuario */}
              {user.tipo_usuario.nombre !== 'admin' && (
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Estado del Usuario
                  </h3>
                  
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      name="activo"
                      checked={formData.activo}
                      onChange={handleChange}
                      className="h-4 w-4 text-psico-azul-principal focus:ring-psico-azul-principal border-gray-300 rounded"
                    />
                    <label className="ml-2 block text-sm text-gray-900">
                      Usuario activo
                    </label>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Los usuarios inactivos no podrán iniciar sesión en el sistema
                  </p>
                </div>
              )}

              {/* Asignación de Agentes IA */}
              {agentes.length > 0 && (
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Asignación de Agentes IA
                  </h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Agentes Asignados
                    </label>
                    <div className="border border-gray-300 rounded-md bg-white p-3 max-h-[200px] overflow-y-auto">
                      {agentes.map(agente => (
                        <label
                          key={agente.id}
                          className="flex items-center p-2 hover:bg-gray-50 rounded cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={formData.agentes_asignados.includes(agente.id)}
                            onChange={() => handleAgenteToggle(agente.id)}
                            className="h-4 w-4 text-psico-azul-principal focus:ring-psico-azul-principal border-gray-300 rounded mr-3"
                          />
                          <span className="text-lg mr-2">{agente.avatar}</span>
                          <div className="flex-1">
                            <div className="font-medium text-sm text-gray-900">{agente.nombre}</div>
                            <div className="text-xs text-gray-600">{agente.descripcion}</div>
                          </div>
                        </label>
                      ))}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Selecciona los agentes que estarán disponibles para este usuario
                    </p>
                    {formData.agentes_asignados.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs text-psico-azul-principal">
                          {formData.agentes_asignados.length} agente(s) seleccionado(s):
                        </p>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {formData.agentes_asignados.map(agenteId => {
                            const agente = agentes.find(a => a.id === agenteId);
                            return agente ? (
                              <span 
                                key={agenteId}
                                className="inline-flex items-center px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-md"
                              >
                                {agente.avatar} {agente.nombre}
                              </span>
                            ) : null;
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Botones */}
              <div className="flex justify-end space-x-4 pt-6">
                <button
                  type="button"
                  onClick={() => {
                    if (hasChanges() && !window.confirm('¿Estás seguro de cancelar? Se perderán los cambios no guardados.')) {
                      return;
                    }
                    navigate('/users');
                  }}
                  className="btn-secondary"
                  disabled={loading}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={loading || !hasChanges()}
                >
                  {loading ? (
                    <div className="flex items-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Actualizando Usuario...
                    </div>
                  ) : (
                    hasChanges() ? 'Guardar Cambios' : 'Sin Cambios'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
};

export default EditUser;