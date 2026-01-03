import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import LoadingSpinner from './common/LoadingSpinner';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');
  
  const [formData, setFormData] = useState({
    new_password: '',
    confirm_password: ''
  });
  const [loading, setLoading] = useState(false);
  const [verifyingToken, setVerifyingToken] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [tokenData, setTokenData] = useState(null);

  // Verificar token al cargar el componente
  useEffect(() => {
    if (!token) {
      setError('Token no proporcionado en la URL');
      setVerifyingToken(false);
      return;
    }

    verifyToken();
  }, [token]);

  const verifyToken = async () => {
    try {
      setVerifyingToken(true);
      const response = await api.verifyResetToken(token);
      setTokenData(response);
      setVerifyingToken(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Token no válido o expirado');
      setVerifyingToken(false);
    }
  };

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
    
    // Validaciones
    if (!formData.new_password || !formData.confirm_password) {
      setError('Todos los campos son requeridos');
      return;
    }

    if (formData.new_password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    if (formData.new_password !== formData.confirm_password) {
      setError('Las contraseñas no coinciden');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await api.changePassword(token, formData.new_password, formData.confirm_password);
      setSuccess(true);
      
      // Redirigir al login después de 3 segundos
      setTimeout(() => {
        navigate('/login', { 
          state: { 
            message: 'Contraseña cambiada exitosamente. Puedes iniciar sesión.' 
          } 
        });
      }, 3000);

    } catch (err) {
      setError(err.response?.data?.error || 'Error al cambiar la contraseña');
    } finally {
      setLoading(false);
    }
  };

  const goToLogin = () => {
    navigate('/login');
  };

  if (verifyingToken) {
    return (
      <div className="min-h-screen h-screen gradient-psico-principal flex items-center justify-center py-4 px-4">
        <div className="bg-white rounded-xl psico-shadow-lg p-8 max-w-md w-full text-center">
          <LoadingSpinner />
          <p className="mt-4 text-psico-gris-oscuro">Verificando enlace de reseteo...</p>
        </div>
      </div>
    );
  }

  if (error && !tokenData) {
    return (
      <div className="min-h-screen h-screen gradient-psico-principal flex items-center justify-center py-4 px-4">
        <div className="bg-white rounded-xl psico-shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl">❌</span>
          </div>
          <h2 className="text-2xl font-bold text-psico-gris-oscuro mb-4">
            Enlace No Válido
          </h2>
          <p className="text-red-600 mb-6">{error}</p>
          <button
            onClick={goToLogin}
            className="btn-secondary w-full"
          >
            Volver al Login
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen h-screen gradient-psico-principal flex items-center justify-center py-4 px-4">
        <div className="bg-white rounded-xl psico-shadow-lg p-8 max-w-md w-full text-center">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl">✅</span>
          </div>
          <h2 className="text-2xl font-bold text-psico-gris-oscuro mb-4">
            ¡Contraseña Actualizada!
          </h2>
          <p className="text-green-600 mb-4">
            Tu contraseña ha sido cambiada exitosamente.
          </p>
          <p className="text-psico-gris-medio mb-6">
            Redirigiendo al login en 3 segundos...
          </p>
          <button
            onClick={goToLogin}
            className="btn-primary w-full"
          >
            Ir al Login Ahora
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen h-screen gradient-psico-principal flex items-center justify-center py-4 px-4">
      {/* Background pattern */}
      <div className="absolute inset-0 bg-black bg-opacity-5"></div>
      
      <div className="relative max-w-md w-full space-y-6">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto w-20 h-20 bg-white rounded-full flex items-center justify-center psico-shadow-lg mb-4">
            <span className="text-4xl">🔐</span>
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">
            Restablecer Contraseña
          </h2>
          <p className="text-blue-100">
            Ingresa tu nueva contraseña para {tokenData?.user?.nombre}
          </p>
          <p className="text-blue-200 text-sm mt-2">
            {tokenData?.user?.email}
          </p>
        </div>
        
        {/* Formulario */}
        <div className="bg-white rounded-xl psico-shadow-lg p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="new_password" className="block text-sm font-medium text-psico-gris-oscuro mb-2">
                Nueva Contraseña
              </label>
              <input
                id="new_password"
                name="new_password"
                type="password"
                required
                className="input-field"
                placeholder="Ingresa tu nueva contraseña"
                value={formData.new_password}
                onChange={handleChange}
                disabled={loading}
                minLength={6}
              />
              <p className="text-xs text-psico-gris-medio mt-1">
                Mínimo 6 caracteres
              </p>
            </div>

            <div>
              <label htmlFor="confirm_password" className="block text-sm font-medium text-psico-gris-oscuro mb-2">
                Confirmar Contraseña
              </label>
              <input
                id="confirm_password"
                name="confirm_password"
                type="password"
                required
                className="input-field"
                placeholder="Confirma tu nueva contraseña"
                value={formData.confirm_password}
                onChange={handleChange}
                disabled={loading}
                minLength={6}
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md">
                <div className="flex items-center">
                  <span className="mr-2">⚠️</span>
                  {error}
                </div>
              </div>
            )}

            {/* Info sobre seguridad */}
            <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
              <div className="flex items-start">
                <span className="mr-2 text-blue-500">💡</span>
                <div className="text-blue-700 text-sm">
                  <p className="font-semibold mb-1">Consejos para una contraseña segura:</p>
                  <ul className="text-xs space-y-1">
                    <li>• Al menos 6 caracteres</li>
                    <li>• Combina letras, números y símbolos</li>
                    <li>• No uses información personal obvia</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Cambiando contraseña...
                  </div>
                ) : (
                  '🔐 Cambiar Contraseña'
                )}
              </button>

              <button
                type="button"
                onClick={goToLogin}
                className="btn-secondary w-full"
                disabled={loading}
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>

        {/* Info del token */}
        {tokenData?.expires_at && (
          <div className="bg-white bg-opacity-20 rounded-lg p-4 text-center">
            <p className="text-blue-100 text-sm">
              ⏰ Este enlace expira el {new Date(tokenData.expires_at).toLocaleString('es-ES')}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;
