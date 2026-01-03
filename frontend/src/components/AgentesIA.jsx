import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import PageLayout from './layout/PageLayout';
import Button from './common/Button';
import { agentService } from '../services/api';
import ErrorMessage from './common/ErrorMessage';
import LoadingSpinner from './common/LoadingSpinner';

const AgentesIA = () => {
  const { user } = useAuth();
  const [agentes, setAgentes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAgent, setEditingAgent] = useState(null);

  // Header props
  const headerProps = {
    title: "Gestión de Agentes IA",
    subtitle: "Crear y administrar agentes especializados",
    backTo: "/dashboard",
    backLabel: "Volver al Dashboard",
    children: (
      <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
        <span className="text-white font-bold text-lg">🤖</span>
      </div>
    )
  };

  // Cargar agentes
  const loadAgentes = async () => {
    try {
      setLoading(true);
      const response = await agentService.getAgentes();
      setAgentes(response.agentes);
    } catch (error) {
      console.error('Error cargando agentes:', error);
      setError('Error al cargar los agentes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAgentes();
  }, []);

  const handleCreateAgent = () => {
    setEditingAgent(null);
    setShowCreateModal(true);
  };

  const handleEditAgent = (agent) => {
    setEditingAgent(agent);
    setShowCreateModal(true);
  };

  const handleDeleteAgent = async (agentId) => {
    if (!confirm('¿Estás seguro de que quieres eliminar este agente?')) return;

    try {
      await agentService.deleteAgente(agentId);
      await loadAgentes();
    } catch (error) {
      console.error('Error eliminando agente:', error);
      setError('Error al eliminar el agente');
    }
  };

  const handleModalClose = () => {
    setShowCreateModal(false);
    setEditingAgent(null);
    loadAgentes();
  };

  if (loading) return <LoadingSpinner />;
  if (user?.tipo_usuario?.nombre !== 'admin') {
    return (
      <PageLayout headerProps={headerProps}>
        <ErrorMessage>
          No tienes permisos para acceder a esta página.
        </ErrorMessage>
      </PageLayout>
    );
  }

  return (
    <PageLayout headerProps={headerProps}>
      {error && <ErrorMessage>{error}</ErrorMessage>}

      {/* Header con botón crear */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h2 className="text-xl font-semibold text-psico-gris-oscuro">
              Lista de Agentes IA ({agentes.length} total)
            </h2>
          </div>
          <Button
            onClick={handleCreateAgent}
            variant="especial"
            icon="➕"
          >
            Crear Nuevo Agente
          </Button>
        </div>
      </div>

      {/* Tabla de agentes */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-psico-gris-medio uppercase tracking-wider">
                  Agente
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-psico-gris-medio uppercase tracking-wider">
                  Modelo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-psico-gris-medio uppercase tracking-wider">
                  Estadísticas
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
              {agentes.map((agente) => (
                <tr key={agente.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div>
                      <div className="flex items-center space-x-3">
                        <span className="text-2xl">{agente.avatar}</span>
                        <div>
                          <div className="text-sm font-medium text-psico-gris-oscuro">
                            {agente.nombre}
                          </div>
                          <div className="text-sm text-psico-gris-medio line-clamp-2 max-w-xs">
                            {agente.descripcion}
                          </div>
                          <div className="text-xs text-gray-400">
                            Creado por: {agente.creado_por?.nombre}
                          </div>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-psico-gris-medio">
                    <div>
                      <div className="font-medium">{agente.modelo}</div>
                      <div className="text-xs text-gray-500">
                        Temp: {agente.temperatura} | Tokens: {agente.max_tokens}
                      </div>
                      {agente.archivo_original && (
                        <div className="text-xs text-blue-600 flex items-center">
                          📄 {agente.archivo_original}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-psico-gris-medio">
                    <div className="flex space-x-4">
                      <div className="text-center">
                        <div className="font-semibold text-psico-azul-principal">
                          {agente._count?.asignaciones || 0}
                        </div>
                        <div className="text-xs text-gray-600">Asignaciones</div>
                      </div>
                      <div className="text-center">
                        <div className="font-semibold text-psico-verde-apoyo">
                          {agente._count?.conversaciones || 0}
                        </div>
                        <div className="text-xs text-gray-600">Conversaciones</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      agente.activo 
                        ? 'badge-activo' 
                        : 'badge-inactivo'
                    }`}>
                      {agente.activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <Button 
                        variant="secondary"
                        onClick={() => handleEditAgent(agente)}
                      >
                        Editar
                      </Button>
                      <Button 
                        variant="danger"
                        onClick={() => handleDeleteAgent(agente.id)}
                      >
                        Eliminar
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {agentes.length === 0 && (
            <div className="text-center py-12">
              <div className="text-gray-400 text-6xl mb-4">🤖</div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No hay agentes registrados
              </h3>
              <p className="text-gray-500 mb-4">
                Comienza creando tu primer agente especializado
              </p>
              <Button
                onClick={handleCreateAgent}
                variant="especial"
              >
                Crear Primer Agente
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Modal para crear/editar agente */}
      {showCreateModal && (
        <CreateEditAgentModal
          agent={editingAgent}
          onClose={handleModalClose}
        />
      )}
    </PageLayout>
  );
};

// Modal para crear/editar agente
const CreateEditAgentModal = ({ agent, onClose }) => {
  const [formData, setFormData] = useState({
    nombre: agent?.nombre || '',
    descripcion: agent?.descripcion || '',
    avatar: agent?.avatar || '🤖',
    prompt_sistema: agent?.prompt_sistema || '',
    modelo: agent?.modelo || 'gemini-2.5-flash', // Updated to latest recommended model
    temperatura: agent?.temperatura || 0.7,
    max_tokens: agent?.max_tokens || 1024,
    top_p: agent?.top_p || 0.8,
    top_k: agent?.top_k || 40,
    activo: agent?.activo !== undefined ? agent.activo : true
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [models, setModels] = useState([]);
  const [loadingModels, setLoadingModels] = useState(true);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [removeDocument, setRemoveDocument] = useState(false);

  const avatarOptions = ['🤖', '🧠', '😌', '👥', '💪', '🧘', '🎯', '🌟', '⚡', '🔮', '🎨', '📚'];

  // Cargar modelos disponibles
  useEffect(() => {
    const loadModels = async () => {
      try {
        const response = await agentService.getModels();
        setModels(response.models);
        console.log('✅ Modelos cargados desde API:', response.models);
      } catch (error) {
        console.error('❌ Error cargando modelos desde API:', error);
        console.log('🔄 Usando modelos de respaldo...');
        // Si falla la carga, usar modelos por defecto actualizados
        setModels([
          {
            id: 'gemini-2.5-pro',
            name: 'Gemini 2.5 Pro',
            description: 'Most powerful thinking model with maximum response accuracy',
            category: 'Latest',
            capabilities: ['Audio', 'Images', 'Video', 'Text', 'PDF']
          },
          {
            id: 'gemini-2.5-flash',
            name: 'Gemini 2.5 Flash',
            description: 'Best price-performance with adaptive thinking',
            category: 'Latest',
            capabilities: ['Audio', 'Images', 'Video', 'Text']
          },
          {
            id: 'gemini-2.5-flash-lite',
            name: 'Gemini 2.5 Flash-Lite',
            description: 'Most cost-efficient with high throughput',
            category: 'Latest',
            capabilities: ['Audio', 'Images', 'Video', 'Text']
          },
          {
            id: 'gemini-2.0-flash',
            name: 'Gemini 2.0 Flash',
            description: 'Next generation features and speed',
            category: 'Current',
            capabilities: ['Audio', 'Images', 'Video', 'Text']
          },
          {
            id: 'gemini-2.0-flash-lite',
            name: 'Gemini 2.0 Flash-Lite',
            description: 'Cost efficiency and low latency',
            category: 'Current',
            capabilities: ['Audio', 'Images', 'Video', 'Text']
          },
          {
            id: 'gemini-2.0-flash-exp',
            name: 'Gemini 2.0 Flash (Experimental)',
            description: 'Experimental model with latest features',
            category: 'Experimental',
            capabilities: ['Audio', 'Images', 'Video', 'Text']
          },
          {
            id: 'gemini-1.5-pro',
            name: 'Gemini 1.5 Pro',
            description: 'Complex reasoning tasks (Legacy)',
            category: 'Legacy',
            capabilities: ['Audio', 'Images', 'Video', 'Text']
          },
          {
            id: 'gemini-1.5-flash',
            name: 'Gemini 1.5 Flash',
            description: 'Fast and versatile performance (Legacy)',
            category: 'Legacy',
            capabilities: ['Audio', 'Images', 'Video', 'Text']
          },
          {
            id: 'gemini-1.5-flash-8b',
            name: 'Gemini 1.5 Flash-8B',
            description: 'High volume and lower intelligence tasks (Legacy)',
            category: 'Legacy',
            capabilities: ['Audio', 'Images', 'Video', 'Text']
          },
          {
            id: 'gemini-pro',
            name: 'Gemini Pro',
            description: 'Classic stable professional model',
            category: 'Classic',
            capabilities: ['Text']
          }
        ]);
      } finally {
        setLoadingModels(false);
      }
    };

    loadModels();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFileError(null);

    try {
      // Create FormData for file upload
      const formDataToSend = new FormData();
      
      // Append all form fields
      Object.keys(formData).forEach(key => {
        formDataToSend.append(key, formData[key]);
      });

      // Append file if selected
      if (selectedFile) {
        formDataToSend.append('documento', selectedFile);
      }

      // Append remove document flag if editing
      if (agent && removeDocument) {
        formDataToSend.append('eliminar_documento', 'true');
      }

      if (agent) {
        await agentService.updateAgenteWithFile(agent.id, formDataToSend);
      } else {
        await agentService.createAgenteWithFile(formDataToSend);
      }
      onClose();
    } catch (error) {
      console.error('Error guardando agente:', error);
      setError(error.response?.data?.error || 'Error al guardar el agente');
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    setFileError(null);

    if (!file) {
      setSelectedFile(null);
      return;
    }

    // Validate file type
    const allowedTypes = ['application/pdf', 'text/plain', 'text/markdown'];
    const allowedExtensions = ['.pdf', '.txt', '.md'];
    const extension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));

    if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(extension)) {
      setFileError('Tipo de archivo no permitido. Solo se permiten PDF, TXT y MD.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }

    // Validate file size (10MB max)
    if (file.size > 10 * 1024 * 1024) {
      setFileError('El archivo es demasiado grande. Máximo 10MB.');
      setSelectedFile(null);
      e.target.value = '';
      return;
    }

    setSelectedFile(file);
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-psico-gris-oscuro">
              {agent ? 'Editar Agente' : 'Crear Nuevo Agente'}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 text-2xl"
            >
              ×
            </button>
          </div>

          {error && <ErrorMessage className="mb-4">{error}</ErrorMessage>}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Información básica */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-psico-gris-oscuro">
                  Información Básica
                </h3>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre del Agente *
                  </label>
                  <input
                    type="text"
                    value={formData.nombre}
                    onChange={(e) => handleChange('nombre', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-psico-azul-principal"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descripción *
                  </label>
                  <textarea
                    value={formData.descripcion}
                    onChange={(e) => handleChange('descripcion', e.target.value)}
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-psico-azul-principal"
                    required
                  />
                </div>

                {/* Avatar */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Avatar
                  </label>
                  <div className="grid grid-cols-6 gap-2">
                    {avatarOptions.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => handleChange('avatar', emoji)}
                        className={`w-10 h-10 rounded-md border-2 flex items-center justify-center text-lg transition-all ${
                          formData.avatar === emoji
                            ? 'border-psico-azul-principal bg-psico-azul-principal bg-opacity-10'
                            : 'border-gray-300 hover:border-psico-azul-principal'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Configuración técnica */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-psico-gris-oscuro">
                  Configuración del Modelo
                </h3>

                {/* Selector de modelo */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Modelo de IA *
                  </label>
                  {loadingModels ? (
                    <div className="w-full px-3 py-2 border border-gray-300 rounded-md bg-gray-50">
                      Cargando modelos...
                    </div>
                  ) : (
                    <select
                      value={formData.modelo}
                      onChange={(e) => handleChange('modelo', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-psico-azul-principal"
                      required
                    >
                      {/* Group models by category */}
                      {['Latest', 'Current', 'Experimental', 'Legacy', 'Classic'].map(category => {
                        const categoryModels = models.filter(model => model.category === category);
                        console.log(`🔍 Category ${category}:`, categoryModels);
                        if (categoryModels.length === 0) return null;
                        
                        return (
                          <optgroup key={category} label={`${category} Models`}>
                            {categoryModels.map((model) => (
                              <option key={model.id} value={model.id}>
                                {model.name}
                              </option>
                            ))}
                          </optgroup>
                        );
                      })}
                      
                      {/* Debug: show all models without category */}
                      {(() => {
                        const modelsWithoutCategory = models.filter(model => !model.category);
                        console.log('🔍 Models without category:', modelsWithoutCategory);
                        console.log('🔍 All models:', models);
                        return null;
                      })()}
                      
                      {/* Fallback for models without category */}
                      {models.filter(model => !model.category).length > 0 && (
                        <optgroup label="Other Models">
                          {models.filter(model => !model.category).map((model) => (
                            <option key={model.id} value={model.id}>
                              {model.name}
                            </option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                  )}
                  {formData.modelo && models.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {(() => {
                        const selectedModel = models.find(m => m.id === formData.modelo);
                        if (!selectedModel) return null;
                        
                        return (
                          <>
                            <p className="text-xs text-gray-600">
                              <strong>Description:</strong> {selectedModel.description}
                            </p>
                            {selectedModel.capabilities && (
                              <p className="text-xs text-gray-500">
                                <strong>Capabilities:</strong> {selectedModel.capabilities.join(', ')}
                              </p>
                            )}
                            {selectedModel.category && (
                              <p className="text-xs text-blue-600">
                                <strong>Category:</strong> {selectedModel.category}
                              </p>
                            )}
                          </>
                        );
                      })()}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Temperatura
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="2"
                      step="0.1"
                      value={formData.temperatura}
                      onChange={(e) => handleChange('temperatura', parseFloat(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-psico-azul-principal"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      0.0 = Más determinista, 2.0 = Más creativo
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Max Tokens
                    </label>
                    <input
                      type="number"
                      min="50"
                      max="4000"
                      value={formData.max_tokens}
                      onChange={(e) => handleChange('max_tokens', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-psico-azul-principal"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Top P
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="1"
                      step="0.1"
                      value={formData.top_p}
                      onChange={(e) => handleChange('top_p', parseFloat(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-psico-azul-principal"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Top K
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={formData.top_k}
                      onChange={(e) => handleChange('top_k', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-psico-azul-principal"
                    />
                  </div>
                </div>

                {/* Opciones */}
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="activo"
                      checked={formData.activo}
                      onChange={(e) => handleChange('activo', e.target.checked)}
                      className="rounded border-gray-300 text-psico-azul-principal focus:ring-psico-azul-principal"
                    />
                    <label htmlFor="activo" className="text-sm text-gray-700">
                      Agente activo
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Prompt del sistema */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Prompt del Sistema *
              </label>
              <textarea
                value={formData.prompt_sistema}
                onChange={(e) => handleChange('prompt_sistema', e.target.value)}
                rows="6"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-psico-azul-principal"
                placeholder="Eres un asistente especializado en..."
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Define el comportamiento y especialización del agente
              </p>
            </div>

            {/* Document Upload Section */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-lg font-semibold text-psico-gris-oscuro mb-3">
                📄 Contexto Documental (Opcional)
              </h3>
              
              {/* Current document info for editing */}
              {agent && agent.archivo_original && !removeDocument && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-blue-800">
                        📎 Documento actual: {agent.archivo_original}
                      </p>
                      <p className="text-xs text-blue-600">
                        Cargado el: {new Date(agent.fecha_carga_archivo).toLocaleDateString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRemoveDocument(true)}
                      className="text-red-600 hover:text-red-800 text-sm underline"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              )}

              {/* Remove document confirmation */}
              {removeDocument && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
                  <p className="text-sm text-red-800">
                    ⚠️ El documento será eliminado al guardar
                  </p>
                  <button
                    type="button"
                    onClick={() => setRemoveDocument(false)}
                    className="text-blue-600 hover:text-blue-800 text-sm underline"
                  >
                    Cancelar eliminación
                  </button>
                </div>
              )}

              {/* File upload input */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {agent ? 'Reemplazar documento' : 'Subir documento'}
                </label>
                <input
                  type="file"
                  accept=".pdf,.txt,.md"
                  onChange={handleFileSelect}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-psico-azul-principal file:mr-4 file:py-1 file:px-3 file:rounded file:border-0 file:text-sm file:bg-psico-azul-principal file:text-white hover:file:bg-psico-azul-oscuro"
                />
                
                {fileError && (
                  <p className="text-sm text-red-600 mt-1">❌ {fileError}</p>
                )}
                
                {selectedFile && !fileError && (
                  <p className="text-sm text-green-600 mt-1">
                    ✅ Archivo seleccionado: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </p>
                )}

                <p className="text-xs text-gray-500 mt-2">
                  📝 Formatos soportados: PDF, TXT, MD (máximo 10MB)
                  <br />
                  💡 El contenido del documento se extraerá automáticamente y se utilizará como contexto adicional para el agente.
                </p>
              </div>
            </div>

            {/* Botones */}
            <div className="flex space-x-4 pt-4">
              <Button
                type="button"
                onClick={onClose}
                variant="secondary"
                fullWidth
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="especial"
                fullWidth
                disabled={loading}
              >
                {loading ? 'Guardando...' : (agent ? 'Actualizar' : 'Crear Agente')}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AgentesIA;
