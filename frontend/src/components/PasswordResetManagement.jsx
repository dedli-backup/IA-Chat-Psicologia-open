import { useState, useEffect } from 'react';
import api from '../services/api';
import PageLayout from './layout/PageLayout';
import Card from './common/Card';
import Button from './common/Button';
import LoadingSpinner from './common/LoadingSpinner';
import ErrorMessage from './common/ErrorMessage';

const PasswordResetManagement = () => {
  const [solicitudes, setSolicitudes] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [showProcessModal, setShowProcessModal] = useState(false);
  const [selectedSolicitud, setSelectedSolicitud] = useState(null);
  const [processFormData, setProcessFormData] = useState({
    accion: '',
    nueva_password: '',
    respuesta_admin: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [solicitudesData, statsData] = await Promise.all([
        api.getPendingResetRequests(),
        api.getResetRequestStats()
      ]);
      
      setSolicitudes(solicitudesData.solicitudes || []);
      setStats(statsData);
    } catch (err) {
      setError('Error cargando datos: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const openProcessModal = (solicitud, accion) => {
    setSelectedSolicitud(solicitud);
    setProcessFormData({
      accion,
      nueva_password: '',
      respuesta_admin: ''
    });
    setShowProcessModal(true);
    setError('');
  };

  const handleProcessSubmit = async (e) => {
    e.preventDefault();
    
    if (!processFormData.accion) {
      setError('Acción requerida');
      return;
    }

    if (processFormData.accion === 'aprobar' && !processFormData.nueva_password) {
      setError('Nueva contraseña requerida para aprobar');
      return;
    }

    try {
      setProcessingId(selectedSolicitud.id);
      await api.processResetRequest(
        selectedSolicitud.id,
        processFormData.accion,
        processFormData.nueva_password,
        processFormData.respuesta_admin
      );

      // Recargar datos
      await loadData();
      setShowProcessModal(false);
      setSelectedSolicitud(null);
      setProcessFormData({
        accion: '',
        nueva_password: '',
        respuesta_admin: ''
      });
      
    } catch (err) {
      setError('Error procesando solicitud: ' + (err.response?.data?.error || err.message));
    } finally {
      setProcessingId(null);
    }
  };

  const formatFecha = (fecha) => {
    return new Date(fecha).toLocaleString('es-MX', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const generateRandomPassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let password = '';
    for (let i = 0; i < 8; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setProcessFormData({
      ...processFormData,
      nueva_password: password
    });
  };

  if (loading) return <LoadingSpinner />;

  const headerProps = {
    title: "Gestión de Contraseñas",
    subtitle: "Administración de solicitudes de reseteo de contraseñas",
    children: (
      <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
        <span className="text-white font-bold text-lg">🔐</span>
      </div>
    )
  };

  return (
    <PageLayout headerProps={headerProps}>
      {/* Welcome Message */}
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-psico-gris-oscuro mb-2">
          Panel de Reseteo de Contraseñas
        </h2>
        <p className="text-psico-gris-medio">
          Gestiona las solicitudes de recuperación de contraseña de los usuarios
        </p>
      </div>

      <div className="space-y-6">
      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card title="Solicitudes Pendientes" icon="⏳" variant="gradient" className="border-l-4 border-orange-500">
          <div className="flex items-center justify-between">
            <div className="text-3xl font-bold text-orange-600">
              {stats.pendientes || 0}
            </div>
            <div className="text-orange-500 text-sm">
              Esperando respuesta
            </div>
          </div>
        </Card>
        
        <Card title="Solicitudes Aprobadas" icon="✅" variant="gradient" className="border-l-4 border-green-500">
          <div className="flex items-center justify-between">
            <div className="text-3xl font-bold text-green-600">
              {stats.aprobadas || 0}
            </div>
            <div className="text-green-500 text-sm">
              Contraseñas reseteadas
            </div>
          </div>
        </Card>
        
        <Card title="Solicitudes Rechazadas" icon="❌" variant="gradient" className="border-l-4 border-red-500">
          <div className="flex items-center justify-between">
            <div className="text-3xl font-bold text-red-600">
              {stats.rechazadas || 0}
            </div>
            <div className="text-red-500 text-sm">
              No autorizadas
            </div>
          </div>
        </Card>
        
        <Card title="Solicitudes de Hoy" icon="📅" variant="gradient" className="border-l-4 border-blue-500">
          <div className="flex items-center justify-between">
            <div className="text-3xl font-bold text-blue-600">
              {stats.total_hoy || 0}
            </div>
            <div className="text-blue-500 text-sm">
              Recibidas hoy
            </div>
          </div>
        </Card>
      </div>

      {/* Lista de solicitudes pendientes */}
      <Card title="Solicitudes Pendientes de Revisión" icon="📋" variant="gradient" className="border-l-4 border-psico-azul-principal">
        {error && <ErrorMessage message={error} />}
        
        {solicitudes.length === 0 ? (
          <div className="text-center py-12 text-psico-gris-medio">
            <div className="text-8xl mb-6">🎉</div>
            <h3 className="text-xl font-semibold mb-2">¡Excelente trabajo!</h3>
            <p className="text-lg mb-2">No hay solicitudes pendientes</p>
            <p className="text-sm">Todas las solicitudes han sido procesadas correctamente</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="mb-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-700">
                <strong>💡 Tip:</strong> Procesa las solicitudes de manera oportuna para mantener la satisfacción de los usuarios
              </p>
            </div>
            
            {solicitudes.map((solicitud) => (
              <div key={solicitud.id} className="border border-gray-200 rounded-lg p-6 hover:bg-gray-50 transition-colors duration-200 shadow-sm">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="w-10 h-10 bg-gradient-to-r from-psico-azul-principal to-psico-azul-oscuro rounded-full flex items-center justify-center">
                        <span className="text-white font-bold text-sm">
                          {solicitud.usuario.nombre.charAt(0).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-semibold text-lg text-psico-gris-oscuro">
                          {solicitud.usuario.nombre}
                        </h3>
                        <div className="flex items-center space-x-2">
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full font-medium">
                            {solicitud.usuario.tipo_usuario.nombre.toUpperCase()}
                          </span>
                          <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded-full font-medium">
                            PENDIENTE
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-psico-gris-medio">
                      <div className="space-y-2">
                        <p><strong className="text-psico-gris-oscuro">📧 Email:</strong> {solicitud.email}</p>
                        <p><strong className="text-psico-gris-oscuro">🏢 Dependencia:</strong> {solicitud.usuario.dependencia?.nombre || 'Sin asignar'}</p>
                      </div>
                      <div className="space-y-2">
                        <p><strong className="text-psico-gris-oscuro">📅 Fecha:</strong> {formatFecha(solicitud.fecha_solicitud)}</p>
                        {solicitud.motivo && (
                          <p><strong className="text-psico-gris-oscuro">📝 Motivo:</strong> {solicitud.motivo}</p>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex flex-col space-y-2 ml-6">
                    <Button
                      variant="especial"
                      size="sm"
                      onClick={() => openProcessModal(solicitud, 'aprobar')}
                      disabled={processingId === solicitud.id}
                      icon="✅"
                      className="min-w-[120px]"
                    >
                      {processingId === solicitud.id ? 'Procesando...' : 'Aprobar'}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openProcessModal(solicitud, 'rechazar')}
                      disabled={processingId === solicitud.id}
                      icon="❌"
                      className="min-w-[120px]"
                    >
                      Rechazar
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Modal de procesamiento */}
      {showProcessModal && selectedSolicitud && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-r from-psico-azul-principal to-psico-azul-oscuro rounded-full flex items-center justify-center">
                    <span className="text-white font-bold text-lg">
                      {processFormData.accion === 'aprobar' ? '✅' : '❌'}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xl font-semibold text-psico-gris-oscuro">
                      {processFormData.accion === 'aprobar' ? 'Aprobar Solicitud' : 'Rechazar Solicitud'}
                    </h3>
                    <p className="text-sm text-psico-gris-medio">
                      {processFormData.accion === 'aprobar' ? 
                        'Se generará una nueva contraseña para el usuario' : 
                        'La solicitud será marcada como rechazada'
                      }
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowProcessModal(false)}
                  className="text-psico-gris-medio hover:text-psico-gris-oscuro text-2xl hover:bg-gray-100 rounded-full w-8 h-8 flex items-center justify-center transition-colors"
                >
                  ×
                </button>
              </div>

              <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                <h4 className="font-semibold text-psico-gris-oscuro mb-3 flex items-center">
                  <span className="mr-2">👤</span>
                  Información del Usuario
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                  <p><strong>Nombre:</strong> {selectedSolicitud.usuario.nombre}</p>
                  <p><strong>Email:</strong> {selectedSolicitud.email}</p>
                  <p><strong>Tipo:</strong> {selectedSolicitud.usuario.tipo_usuario.nombre}</p>
                  <p><strong>Dependencia:</strong> {selectedSolicitud.usuario.dependencia?.nombre || 'Sin asignar'}</p>
                </div>
                {selectedSolicitud.motivo && (
                  <div className="mt-3 pt-3 border-t border-blue-200">
                    <p className="text-sm"><strong>Motivo:</strong> {selectedSolicitud.motivo}</p>
                  </div>
                )}
              </div>

              <form onSubmit={handleProcessSubmit} className="space-y-6">
                {processFormData.accion === 'aprobar' && (
                  <div>
                    <label className="block text-sm font-semibold text-psico-gris-oscuro mb-3">
                      🔑 Nueva Contraseña *
                    </label>
                    <div className="flex space-x-3">
                      <input
                        type="text"
                        required
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-psico-azul-principal focus:border-transparent transition-all"
                        placeholder="Ingresa la nueva contraseña"
                        value={processFormData.nueva_password}
                        onChange={(e) => setProcessFormData({
                          ...processFormData,
                          nueva_password: e.target.value
                        })}
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={generateRandomPassword}
                        icon="🎲"
                        className="px-4"
                      >
                        Generar
                      </Button>
                    </div>
                    <p className="text-xs text-psico-gris-medio mt-2">
                      💡 Usa el botón "Generar" para crear una contraseña segura automáticamente
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-psico-gris-oscuro mb-3">
                    💬 Mensaje para el Usuario (opcional)
                  </label>
                  <textarea
                    rows="4"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-psico-azul-principal focus:border-transparent transition-all resize-none"
                    placeholder={processFormData.accion === 'aprobar' ? 
                      "Ejemplo: Tu solicitud ha sido aprobada. Tu nueva contraseña es temporal, por favor cámbiala después del primer inicio de sesión." :
                      "Ejemplo: No pudimos procesar tu solicitud. Por favor contacta al administrador para más información."
                    }
                    value={processFormData.respuesta_admin}
                    onChange={(e) => setProcessFormData({
                      ...processFormData,
                      respuesta_admin: e.target.value
                    })}
                  />
                </div>

                {error && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <ErrorMessage message={error} />
                  </div>
                )}

                <div className="flex space-x-3 pt-4 border-t border-gray-200">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setShowProcessModal(false)}
                    disabled={processingId === selectedSolicitud.id}
                    className="flex-1"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    variant={processFormData.accion === 'aprobar' ? 'especial' : 'secondary'}
                    disabled={processingId === selectedSolicitud.id}
                    icon={processFormData.accion === 'aprobar' ? '✅' : '❌'}
                    className="flex-1"
                  >
                    {processingId === selectedSolicitud.id ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Procesando...
                      </div>
                    ) : (
                      processFormData.accion === 'aprobar' ? 'Aprobar y Resetear' : 'Rechazar Solicitud'
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      </div>
    </PageLayout>
  );
};

export default PasswordResetManagement;
