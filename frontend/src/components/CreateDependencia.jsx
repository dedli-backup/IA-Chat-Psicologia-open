import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dependenciaService } from '../services/api';
import PageLayout from './layout/PageLayout';
import LoadingSpinner from './common/LoadingSpinner';
import ErrorMessage from './common/ErrorMessage';
import Button from './common/Button';
import FormField from './common/FormField';

const CreateDependencia = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [formData, setFormData] = useState({
    nombre: '',
    descripcion: '',
    tipo: ''
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [tiposDependencia, setTiposDependencia] = useState([]);
  const [loadingTipos, setLoadingTipos] = useState(true);

  // Cargar tipos de dependencia
  useEffect(() => {
    const loadTiposDependencia = async () => {
      try {
        const response = await dependenciaService.getTiposDependencia();
        setTiposDependencia(response.tipos);
      } catch (error) {
        console.error('Error cargando tipos de dependencia:', error);
        // Usar tipos por defecto si falla
        setTiposDependencia([
          { value: 'facultad', label: 'Facultad' },
          { value: 'departamento', label: 'Departamento' },
          { value: 'centro', label: 'Centro' },
          { value: 'direccion', label: 'Dirección' },
          { value: 'instituto', label: 'Instituto' },
          { value: 'empresa', label: 'Empresa' },
          { value: 'otro', label: 'Otro' }
        ]);
      } finally {
        setLoadingTipos(false);
      }
    };

    loadTiposDependencia();
  }, []);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    
    try {
      const dependenciaData = {
        nombre: formData.nombre.trim(),
        descripcion: formData.descripcion.trim() || null,
        tipo: formData.tipo
      };

      const response = await dependenciaService.createDependencia(dependenciaData);
      
      alert(`Dependencia "${response.dependencia.nombre}" creada exitosamente`);
      navigate('/dependencias');
      
    } catch (error) {
      console.error('Error creando dependencia:', error);
      
      if (error.response?.data?.error) {
        setErrors({ general: error.response.data.error });
      } else {
        setErrors({ general: 'Error al crear dependencia. Intenta nuevamente.' });
      }
      
      if (error.response?.status === 401) {
        logout();
      }
    } finally {
      setLoading(false);
    }
  };

  const headerProps = {
    title: "Crear Nueva Dependencia",
    subtitle: "Agregar una nueva dependencia al sistema",
    backTo: "/dependencias",
    backLabel: "Volver a Dependencias",
    children: (
      <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
        <span className="text-white font-bold text-lg">🏢</span>
      </div>
    )
  };

  if (loadingTipos) return <LoadingSpinner />;

  return (
    <PageLayout headerProps={headerProps}>
      <div className="max-w-4xl mx-auto">
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Error General */}
            {errors.general && (
              <ErrorMessage>{errors.general}</ErrorMessage>
            )}

            {/* Información Básica */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Información de la Dependencia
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
                  placeholder="Descripción detallada de la dependencia (opcional)"
                  rows={4}
                  helperText="Información adicional sobre la dependencia, sus funciones o características"
                />
              </div>
            </div>

            {/* Ejemplos por tipo */}
            {formData.tipo && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="text-sm font-medium text-blue-900 mb-2">
                  💡 Ejemplos de {tiposDependencia.find(t => t.value === formData.tipo)?.label}:
                </h4>
                <div className="text-sm text-blue-800">
                  {formData.tipo === 'facultad' && (
                    <ul className="list-disc list-inside space-y-1">
                      <li>Facultad de Psicología UANL</li>
                      <li>Facultad de Ciencias de la Salud</li>
                    </ul>
                  )}
                  {formData.tipo === 'departamento' && (
                    <ul className="list-disc list-inside space-y-1">
                      <li>Departamento de Psicología Clínica</li>
                      <li>Departamento de Psicología Educativa</li>
                      <li>Departamento de Neuropsicología</li>
                    </ul>
                  )}
                  {formData.tipo === 'centro' && (
                    <ul className="list-disc list-inside space-y-1">
                      <li>Centro de Investigación Psicológica</li>
                      <li>Centro de Atención Psicológica</li>
                    </ul>
                  )}
                  {formData.tipo === 'direccion' && (
                    <ul className="list-disc list-inside space-y-1">
                      <li>Dirección de Sistemas</li>
                      <li>Dirección Académica</li>
                    </ul>
                  )}
                  {formData.tipo === 'empresa' && (
                    <ul className="list-disc list-inside space-y-1">
                      <li>Consultoría ABC S.A. de C.V.</li>
                      <li>Empresa de Recursos Humanos XYZ</li>
                    </ul>
                  )}
                </div>
              </div>
            )}

            {/* Botones */}
            <div className="flex justify-end space-x-4 pt-6">
              <Button
                type="button"
                onClick={() => navigate('/dependencias')}
                variant="secondary"
                disabled={loading}
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="primary"
                disabled={loading}
              >
                {loading ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Creando Dependencia...
                  </div>
                ) : (
                  'Crear Dependencia'
                )}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </PageLayout>
  );
};

export default CreateDependencia;