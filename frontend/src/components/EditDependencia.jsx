import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dependenciaService } from '../services/api';
import PageLayout from './layout/PageLayout';
import LoadingSpinner from './common/LoadingSpinner';
import ErrorMessage from './common/ErrorMessage';
import Button from './common/Button';
import FormField from './common/FormField';

const EditDependencia = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const { logout } = useAuth();

  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    tipo: '',
    activo: true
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

  const [originalData, setOriginalData] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadingDependencia, setLoadingDependencia] = useState(true);
  const [dependencia, setDependencia] = useState(null);
  const [tiposDependencia, setTiposDependencia] = useState([]);

  // Cargar datos de la dependencia
  useEffect(() => {
    const loadDependenciaAndTipos = async () => {
      try {
        const [depResponse, tiposResponse] = await Promise.all([
          dependenciaService.getDependenciaById(id),
          dependenciaService.getTiposDependencia()
        ]);
        
        const dependenciaData = depResponse.dependencia;
        setDependencia(dependenciaData);
        setTiposDependencia(tiposResponse.tipos);
        
        const formDataToSet = {
          nombre: dependenciaData.nombre || '',
          descripcion: dependenciaData.descripcion || '',
          tipo: dependenciaData.tipo || '',
          activo: dependenciaData.activo
        };
        
        setFormData(formDataToSet);
        setOriginalData(formDataToSet);
        
      } catch (error) {
        console.error('Error cargando dependencia:', error);
        if (error.response?.status === 404) {
          alert('Dependencia no encontrada');
          navigate('/dependencias');
        } else if (error.response?.status === 401) {
          logout();
        } else {
          alert('Error al cargar datos de la dependencia');
        }
      } finally {
        setLoadingDependencia(false);
      }
    };

    if (id) {
      loadDependenciaAndTipos();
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

  const validateForm = () => {
    const newErrors = {};

    // Validaciones básicas
    if (!formData.nombre.trim()) newErrors.nombre = 'El nombre es requerido';
    if (!formData.tipo) newErrors.tipo = 'El tipo es requerido';

    // Validación de longitud
    if (formData.nombre.trim().length > 200) {
      newErrors.nombre = 'El nombre no puede exceder 200 caracteres';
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
      const updateData = {};
      Object.keys(formData).forEach(key => {
        if (formData[key] !== originalData[key]) {
          if (typeof formData[key] === 'string') {
            updateData[key] = formData[key].trim();
          } else {
            updateData[key] = formData[key];
          }
        }
      });

      const response = await dependenciaService.updateDependencia(id, updateData);
      
      alert(`Dependencia "${response.dependencia.nombre}" actualizada exitosamente`);
      navigate('/dependencias');
      
    } catch (error) {
      console.error('Error actualizando dependencia:', error);
      
      if (error.response?.data?.error) {
        setErrors({ general: error.response.data.error });
      } else {
        setErrors({ general: 'Error al actualizar dependencia. Intenta nuevamente.' });
      }
      
      if (error.response?.status === 401) {
        logout();
      }
    } finally {
      setLoading(false);
    }
  };

  const headerProps = {
    title: `Editar Dependencia: ${dependencia?.nombre || ''}`,
    subtitle: "Modificar información de la dependencia",
    backTo: "/dependencias",
    backLabel: "Volver a Dependencias",
    children: (
      <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
        <span className="text-white font-bold text-lg">🏢</span>
      </div>
    )
  };

  if (loadingDependencia) return <LoadingSpinner />;

  if (!dependencia) {
    return (
      <PageLayout headerProps={{ title: "Dependencia no encontrada", subtitle: "Error al cargar datos" }}>
        <div className="text-center py-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Dependencia no encontrada</h2>
          <Button onClick={() => navigate('/dependencias')} variant="primary">
            Volver a la lista
          </Button>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout headerProps={headerProps}>
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Información de la Dependencia */}
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Información de la Dependencia
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-blue-50 rounded-lg">
            <div>
              <p className="text-sm text-gray-500">ID:</p>
              <p className="font-medium text-gray-900">{dependencia.id}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Usuarios Asignados:</p>
              <p className="font-medium text-blue-600">
                {dependencia._count?.usuarios || 0} usuario(s)
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Fecha de Creación:</p>
              <p className="font-medium text-gray-900">
                {formatDate(dependencia.created_at)}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Error General */}
            {errors.general && (
              <ErrorMessage>{errors.general}</ErrorMessage>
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

            {/* Información de la Dependencia */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Datos de la Dependencia
              </h3>
              
              <div className="space-y-4">
                <FormField
                  label="Nombre de la Dependencia"
                  name="nombre"
                  value={formData.nombre}
                  onChange={handleChange}
                  error={errors.nombre}
                  placeholder="Ej: Facultad de Psicología UANL"
                  maxLength={200}
                  required
                  helperText={`Máximo 200 caracteres (${formData.nombre.length}/200)`}
                />

                <FormField
                  label="Tipo de Dependencia"
                  name="tipo"
                  type="select"
                  value={formData.tipo}
                  onChange={handleChange}
                  error={errors.tipo}
                  required
                  options={[
                    { value: '', label: 'Seleccionar tipo' },
                    ...tiposDependencia.map(tipo => ({ value: tipo.value, label: tipo.label }))
                  ]}
                />

                <FormField
                  label="Descripción"
                  name="descripcion"
                  type="textarea"
                  value={formData.descripcion}
                  onChange={handleChange}
                  placeholder="Descripción detallada de la dependencia"
                  rows={4}
                  helperText="Información adicional sobre la dependencia, sus funciones o características"
                />
              </div>
            </div>

            {/* Estado de la Dependencia */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Estado de la Dependencia
              </h3>
              
              <div className="flex items-center">
                <input
                  type="checkbox"
                  name="activo"
                  checked={formData.activo}
                  onChange={handleChange}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label className="ml-2 block text-sm text-gray-900">
                  Dependencia activa
                </label>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Las dependencias inactivas no aparecerán en los formularios de asignación
              </p>
              {dependencia._count?.usuarios > 0 && (
                <p className="text-xs text-orange-600 mt-1">
                  ⚠️ Esta dependencia tiene {dependencia._count.usuarios} usuario(s) asignado(s)
                </p>
              )}
            </div>

            {/* Botones */}
            <div className="flex justify-end space-x-4 pt-6">
              <Button
                type="button"
                onClick={() => {
                  if (hasChanges() && !window.confirm('¿Estás seguro de cancelar? Se perderán los cambios no guardados.')) {
                    return;
                  }
                  navigate('/dependencias');
                }}
                variant="secondary"
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={loading || !hasChanges()}
              >
                {loading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Actualizando Dependencia...
                  </div>
                ) : (
                  hasChanges() ? 'Guardar Cambios' : 'Sin Cambios'
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PageLayout>
  );
};

export default EditDependencia;