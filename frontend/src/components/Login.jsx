import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const Login = () => {
  const navigate = useNavigate();
  const { login, user } = useAuth();
  
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetFormData, setResetFormData] = useState({
    email: '',
    motivo: ''
  });
  const [resetMessage, setResetMessage] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  // Redireccionar si ya está logueado
  useEffect(() => {
    if (user) {
      navigate('/dashboard');
    }
  }, [user, navigate]);

  // Bloquear scroll del body cuando el modal esté abierto
  useEffect(() => {
    if (showResetModal) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      document.body.classList.add('modal-open');
      document.documentElement.classList.add('modal-open');
    } else {
      document.body.style.overflow = 'unset';
      document.documentElement.style.overflow = 'unset';
      document.body.classList.remove('modal-open');
      document.documentElement.classList.remove('modal-open');
    }

    // Cleanup cuando el componente se desmonte
    return () => {
      document.body.style.overflow = 'unset';
      document.documentElement.style.overflow = 'unset';
      document.body.classList.remove('modal-open');
      document.documentElement.classList.remove('modal-open');
    };
  }, [showResetModal]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    // Limpiar error cuando el usuario empiece a escribir
    if (error) {
      setError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log('🔄 Intentando login con:', { email: formData.email });
    
    // Validaciones básicas
    if (!formData.email || !formData.password) {
      setError('Email y contraseña son requeridos');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await login(formData.email, formData.password);
      console.log('📊 Resultado del login:', result);
      
      if (!result.success) {
        setError(result.error || 'Error en el login');
      } else {
        console.log('✅ Login exitoso, redirigiendo...');
        navigate('/dashboard');
      }
    } catch (err) {
      console.error('❌ Error en handleSubmit:', err);
      setError('Error inesperado en el login');
    } finally {
      setLoading(false);
    }
  };

  const handleResetChange = (e) => {
    setResetFormData({
      ...resetFormData,
      [e.target.name]: e.target.value
    });
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    
    console.log('🔄 Iniciando proceso de reseteo de contraseña');
    console.log('📧 Email:', resetFormData.email);
    
    if (!resetFormData.email) {
      setError('El email es requerido');
      return;
    }

    setResetLoading(true);
    setError('');
    setResetMessage('');

    try {
      console.log('📞 Llamando a api.sendResetEmail...');
      // Usar el nuevo sistema automático de reseteo
      const result = await api.sendResetEmail(resetFormData.email);
      console.log('✅ Respuesta exitosa:', result);
      setResetMessage(result.message);
      setResetFormData({ email: '', motivo: '' });
      
      // Cerrar modal después de 4 segundos
      setTimeout(() => {
        setShowResetModal(false);
        setResetMessage('');
      }, 4000);
      
    } catch (err) {
      console.error('❌ Error en handleResetSubmit:', err);
      console.error('❌ Error response:', err.response);
      setError(err.response?.data?.error || 'Error al enviar solicitud');
    } finally {
      setResetLoading(false);
    }
  };

  const openResetModal = () => {
    setShowResetModal(true);
    setError('');
    setResetMessage('');
    setResetFormData({ email: '', motivo: '' });
  };

  return (
    <div className="min-h-screen h-screen gradient-psico-principal flex items-center justify-center py-4 sm:py-12 px-4 sm:px-6 lg:px-8 overflow-hidden">
      {/* Background pattern - reduced opacity for better mobile visibility */}
      <div className="absolute inset-0 bg-black bg-opacity-5 sm:bg-opacity-10"></div>
      
      <div className="relative max-w-md w-full space-y-6 sm:space-y-8">
        {/* Logo y Header */}
        <div className="text-center">
          <div className="mx-auto w-20 h-20 sm:w-24 sm:h-24 bg-white rounded-full flex items-center justify-center psico-shadow-lg mb-4 sm:mb-6">
            <span className="text-4xl sm:text-5xl">🧠</span>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white mb-2 px-2">
            Sistema de PsicologÍA
          </h2>
          <p className="text-blue-100 text-base sm:text-lg font-medium px-2">
            Facultad de Psicología UANL
          </p>
          <p className="text-blue-200 text-sm mt-2 px-2">
            Inicia sesión para acceder al sistema
          </p>
        </div>
        
        {/* Formulario */}
        <div className="bg-white rounded-xl psico-shadow-lg p-6 sm:p-8 mx-2 sm:mx-0">
          <form className="space-y-4 sm:space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-psico-gris-oscuro mb-2">
                  Correo Electrónico
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  required
                  className="input-field"
                  placeholder="tu.email@uanl.edu.mx"
                  value={formData.email}
                  onChange={handleChange}
                  disabled={loading}
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-psico-gris-oscuro mb-2">
                  Contraseña
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  className="input-field"
                  placeholder="Tu contraseña"
                  value={formData.password}
                  onChange={handleChange}
                  disabled={loading}
                />
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
                <div className="flex items-center">
                  <span className="mr-2">⚠️</span>
                  {error}
                </div>
              </div>
            )}

            <div>
              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-2.5 sm:py-3 text-base sm:text-lg disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-b-2 border-white mr-2"></div>
                    Iniciando sesión...
                  </div>
                ) : (
                  '🔐 Iniciar Sesión'
                )}
              </button>
            </div>

            {/* Botón de recuperar contraseña */}
            <div className="text-center">
              <button
                type="button"
                onClick={openResetModal}
                className="text-psico-azul-principal hover:text-psico-azul-oscuro text-sm underline"
              >
                ¿Se te olvidó la contraseña?
              </button>
            </div>
          </form>
        </div>

        {/* Modal de reseteo de contraseña */}
        {showResetModal && createPortal(
          <div 
            className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 sm:p-6"
            style={{ 
              position: 'fixed', 
              top: 0, 
              left: 0, 
              width: '100vw', 
              height: '100vh', 
              zIndex: 999999,
              backgroundColor: 'rgba(0, 0, 0, 0.6)'
            }}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowResetModal(false);
              }
            }}
          >
            <div 
              className="bg-white rounded-xl p-6 sm:p-8 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl"
              style={{
                animation: 'modalSlideIn 0.3s ease-out',
                transform: 'scale(1)',
                opacity: 1
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-semibold text-psico-gris-oscuro">
                  Recuperar Contraseña
                </h3>
                <button
                  onClick={() => setShowResetModal(false)}
                  className="text-psico-gris-medio hover:text-psico-gris-oscuro text-2xl leading-none p-1 hover:bg-gray-100 rounded-full w-8 h-8 flex items-center justify-center transition-colors"
                >
                  ×
                </button>
              </div>

              {resetMessage ? (
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md mb-6">
                  <div className="flex items-center">
                    <span className="mr-3 text-xl">📧</span>
                    <div>
                      <p className="font-semibold">¡Correo enviado!</p>
                      <p className="text-sm mt-1">{resetMessage}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div className="bg-blue-50 border border-blue-200 rounded-md p-4 mb-6">
                    <div className="flex items-start">
                      <span className="mr-3 text-blue-500 text-xl">💡</span>
                      <div className="text-blue-700 text-sm">
                        <p className="font-semibold mb-1">¿Cómo funciona?</p>
                        <p>Te enviaremos un enlace seguro a tu correo electrónico para que puedas cambiar tu contraseña inmediatamente.</p>
                      </div>
                    </div>
                  </div>
                
                  <form onSubmit={handleResetSubmit} className="space-y-5">
                    <div>
                      <label className="block text-sm font-medium text-psico-gris-oscuro mb-2">
                        Correo Electrónico
                      </label>
                      <input
                        type="email"
                        name="email"
                        required
                        className="w-full px-4 py-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-psico-azul-principal focus:border-transparent transition-all"
                        placeholder="tu.email@uanl.edu.mx"
                        value={resetFormData.email}
                        onChange={handleResetChange}
                        disabled={resetLoading}
                      />
                      <p className="text-xs text-psico-gris-medio mt-2">
                        Ingresa el correo asociado a tu cuenta
                      </p>
                    </div>

                    {error && (
                      <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
                        <div className="flex items-center">
                          <span className="mr-3 text-xl">⚠️</span>
                          {error}
                        </div>
                      </div>
                    )}

                    <div className="flex space-x-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowResetModal(false)}
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-md text-psico-gris-oscuro hover:bg-gray-50 transition-colors font-medium"
                        disabled={resetLoading}
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={resetLoading}
                        className="flex-1 px-4 py-3 bg-psico-azul-principal text-white rounded-md hover:bg-psico-azul-oscuro disabled:opacity-50 transition-colors font-medium"
                      >
                        {resetLoading ? (
                          <div className="flex items-center justify-center">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Enviando...
                          </div>
                        ) : (
                          <>
                            <span className="mr-2">📧</span>
                            Enviar Enlace
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </>
              )}
            </div>
          </div>,
          document.body
        )}

        {/* Footer */}
        <div className="text-center">
          <p className="text-blue-100 text-sm">
            © 2025 Facultad de Psicología UANL
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;