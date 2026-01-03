import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { userService, dependenciaService, agentService } from '../services/api';
import PageLayout from './layout/PageLayout';

const CreateUser = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    password: '',
    confirmPassword: '',
    tipo_usuario_id: '',
    dependencia_id: '', // Cambio: usar dependencia_id
    semestre: '', // Nuevo: para estudiantes
    grupo: '', // Nuevo: para estudiantes
    agentes_asignados: [] // Nuevo: lista de IDs de agentes asignados
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [tiposUsuario, setTiposUsuario] = useState([]);
  const [dependencias, setDependencias] = useState([]); // Nueva state
  const [agentes, setAgentes] = useState([]); // Nuevo: lista de agentes disponibles
  const [loadingData, setLoadingData] = useState(true);

  // Cargar tipos de usuario, dependencias y agentes desde el backend
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        const [tiposResponse, dependenciasResponse, agentesResponse] = await Promise.all([
          userService.getTiposUsuario(),
          dependenciaService.getDependencias({ activo: 'true' }),
          agentService.getAgentes()
        ]);
        
        setTiposUsuario(tiposResponse.tipos);
        setDependencias(dependenciasResponse.dependencias);
        setAgentes(agentesResponse.agentes || []);
      } catch (error) {
        console.error('Error cargando datos iniciales:', error);
        // Usar datos por defecto si falla
        setTiposUsuario([
          { id: 1, nombre: 'admin', descripcion: 'Administrador del sistema' },
          { id: 2, nombre: 'alumno', descripcion: 'Estudiante de psicología' },
          { id: 3, nombre: 'maestro', descripcion: 'Profesor/Maestro de psicología' },
          { id: 4, nombre: 'cliente', descripcion: 'Cliente externo' }
        ]);
        setDependencias([]);
        setAgentes([]);
      } finally {
        setLoadingData(false);
      }
    };

    loadInitialData();
  }, []);

  const selectedTipo = tiposUsuario.find(tipo => tipo.id === parseInt(formData.tipo_usuario_id));

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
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
    if (!formData.password) newErrors.password = 'La contraseña es requerida';
    if (!formData.confirmPassword) newErrors.confirmPassword = 'Confirmar contraseña es requerido';
    if (!formData.tipo_usuario_id) newErrors.tipo_usuario_id = 'El tipo de usuario es requerido';

    // Validar email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (formData.email && !emailRegex.test(formData.email)) {
      newErrors.email = 'Email inválido';
    }

    // Validar contraseñas
    if (formData.password && formData.password.length < 6) {
      newErrors.password = 'La contraseña debe tener al menos 6 caracteres';
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden';
    }

    // Validaciones específicas para estudiantes
    const selectedTipo = tiposUsuario.find(tipo => tipo.id === parseInt(formData.tipo_usuario_id));
    if (selectedTipo && (selectedTipo.nombre.toLowerCase() === 'estudiante' || selectedTipo.nombre.toLowerCase() === 'alumno')) {
      if (!formData.semestre) {
        newErrors.semestre = 'El semestre es requerido para estudiantes';
      } else {
        const semestreNum = parseInt(formData.semestre);
        if (isNaN(semestreNum) || semestreNum < 1 || semestreNum > 12) {
          newErrors.semestre = 'El semestre debe ser un número entre 1 y 12';
        }
      }

      if (!formData.grupo) {
        newErrors.grupo = 'El grupo es requerido para estudiantes';
      } else if (!/^[A-Z]$/i.test(formData.grupo)) {
        newErrors.grupo = 'El grupo debe ser una sola letra (A, B, C, etc.)';
      }
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    
    try {
      // Preparar datos para enviar
      const userData = {
        nombre: formData.nombre.trim(),
        email: formData.email.toLowerCase().trim(),
        password: formData.password,
        tipo_usuario_id: parseInt(formData.tipo_usuario_id),
        ...(formData.dependencia_id && { dependencia_id: parseInt(formData.dependencia_id) }),
        ...(formData.semestre && { semestre: parseInt(formData.semestre) }),
        ...(formData.grupo && { grupo: formData.grupo.toUpperCase() }),
        ...(formData.agentes_asignados && { agentes_asignados: formData.agentes_asignados })
      };

      const response = await userService.createUser(userData);
      
      alert(`Usuario "${response.usuario.nombre}" creado exitosamente`);
      navigate('/dashboard');
      
    } catch (error) {
      console.error('Error creando usuario:', error);
      
      if (error.response?.data?.error) {
        setErrors({ general: error.response.data.error });
      } else {
        setErrors({ general: 'Error al crear usuario. Intenta nuevamente.' });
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

  const headerProps = {
    title: "Crear Nuevo Usuario",
    backTo: "/dashboard",
    backLabel: "Volver al Dashboard",
    showUserInfo: true
  };

  if (loadingData) {
    return (
      <PageLayout headerProps={headerProps} maxWidth="4xl">
        <div className="flex items-center justify-center min-h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-psico-azul-principal mx-auto mb-4"></div>
            <p className="text-psico-gris-medio">Cargando formulario...</p>
          </div>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout headerProps={headerProps} maxWidth="4xl">
      {/* Opciones de creación de usuarios */}
      <div className="mb-6">
        <div className="bg-gradient-to-r from-psico-azul-suave to-white rounded-lg p-6 border border-psico-azul-claro shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-psico-azul-principal mb-2 flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                </svg>
                ¿Necesitas crear múltiples usuarios?
              </h3>
              <p className="text-psico-gris-medio text-sm">
                Si necesitas crear varios usuarios a la vez, puedes usar nuestra herramienta de carga masiva desde un archivo CSV.
              </p>
            </div>
            <div className="flex-shrink-0">
              <button
                type="button"
                onClick={() => navigate('/bulk-user-upload')}
                className="btn-psico-especial flex items-center space-x-2 px-6 py-3 text-sm font-medium"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                </svg>
                <span>Carga Masiva</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-psico-gris-oscuro flex items-center">
            <svg className="w-5 h-5 mr-2 text-psico-azul-principal" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            Crear Usuario Individual
          </h2>
          <p className="text-psico-gris-medio text-sm mt-1">
            Completa el formulario para crear un nuevo usuario en el sistema
          </p>
        </div>
        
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

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Contraseña *
                    </label>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleChange}
                      className={`input-field ${errors.password ? 'border-red-500' : ''}`}
                      placeholder="Mínimo 6 caracteres"
                    />
                    {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password}</p>}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Confirmar Contraseña *
                    </label>
                    <input
                      type="password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      className={`input-field ${errors.confirmPassword ? 'border-red-500' : ''}`}
                      placeholder="Repetir contraseña"
                    />
                    {errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{errors.confirmPassword}</p>}
                  </div>
                </div>
              </div>

              {/* Tipo de Usuario */}
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-4">
                  Tipo de Usuario
                </h3>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tipo de Usuario *
                  </label>
                  <select
                    name="tipo_usuario_id"
                    value={formData.tipo_usuario_id}
                    onChange={handleChange}
                    className={`input-field ${errors.tipo_usuario_id ? 'border-red-500' : ''}`}
                  >
                    <option value="">Seleccionar tipo de usuario</option>
                    {tiposUsuario.map(tipo => (
                      <option key={tipo.id} value={tipo.id}>
                        {tipo.nombre.charAt(0).toUpperCase() + tipo.nombre.slice(1)} - {tipo.descripcion}
                      </option>
                    ))}
                  </select>
                  {errors.tipo_usuario_id && <p className="text-red-500 text-xs mt-1">{errors.tipo_usuario_id}</p>}
                </div>
              </div>

              {/* Campos específicos para estudiantes */}
              {selectedTipo && (selectedTipo.nombre.toLowerCase() === 'estudiante' || selectedTipo.nombre.toLowerCase() === 'alumno') && (
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    🎓 Información Académica
                  </h3>
                  
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                    <div className="flex items-center mb-2">
                      <span className="text-blue-600 mr-2">ℹ️</span>
                      <span className="text-sm font-medium text-blue-800">Información requerida para estudiantes</span>
                    </div>
                    <p className="text-sm text-blue-700">
                      Los campos de semestre y grupo son obligatorios para organizar a los estudiantes por grupos académicos.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Semestre *
                      </label>
                      <select
                        name="semestre"
                        value={formData.semestre}
                        onChange={handleChange}
                        className={`input-field ${errors.semestre ? 'border-red-500' : ''}`}
                      >
                        <option value="">Seleccionar semestre</option>
                        {[...Array(12)].map((_, i) => (
                          <option key={i + 1} value={i + 1}>
                            {i + 1}° Semestre
                          </option>
                        ))}
                      </select>
                      {errors.semestre && <p className="text-red-500 text-xs mt-1">{errors.semestre}</p>}
                      <p className="text-xs text-gray-500 mt-1">
                        Selecciona el semestre académico actual del estudiante
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Grupo *
                      </label>
                      <select
                        name="grupo"
                        value={formData.grupo}
                        onChange={handleChange}
                        className={`input-field ${errors.grupo ? 'border-red-500' : ''}`}
                      >
                        <option value="">Seleccionar grupo</option>
                        {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(letra => (
                          <option key={letra} value={letra}>
                            Grupo {letra}
                          </option>
                        ))}
                      </select>
                      {errors.grupo && <p className="text-red-500 text-xs mt-1">{errors.grupo}</p>}
                      <p className="text-xs text-gray-500 mt-1">
                        Selecciona la letra del grupo (A, B, C, etc.)
                      </p>
                    </div>
                  </div>

                  {/* Ejemplo visual del grupo */}
                  {formData.semestre && formData.grupo && (
                    <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center">
                        <span className="text-green-600 mr-2">✅</span>
                        <span className="text-sm font-medium text-green-800">
                          Grupo asignado: {formData.semestre}{formData.grupo}
                        </span>
                      </div>
                      <p className="text-sm text-green-700 mt-1">
                        El estudiante pertenecerá al grupo {formData.semestre}{formData.grupo} 
                        ({formData.semestre}° semestre, grupo {formData.grupo})
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Información Adicional por Tipo */}
              {renderTypeSpecificFields()}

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
                  {dependencias.length === 0 && (
                    <p className="text-xs text-psico-naranja-atencion mt-1">
                      ⚠️ No hay dependencias disponibles. El admin puede crearlas desde el menú de gestión.
                    </p>
                  )}
                </div>
              </div>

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
                  onClick={() => navigate('/dashboard')}
                  className="btn-secondary"
                  disabled={loading}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={loading}
                >
                  {loading ? (
                    <div className="flex items-center">
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Creando Usuario...
                    </div>
                  ) : (
                    'Crear Usuario'
                  )}
                </button>
              </div>
            </form>
          </div>
    </PageLayout>
  );
};

export default CreateUser;