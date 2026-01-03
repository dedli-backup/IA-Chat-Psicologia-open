import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import PageLayout from './layout/PageLayout';
import Card from './common/Card';
import Button from './common/Button';
import LoadingSpinner from './common/LoadingSpinner';
import ErrorMessage from './common/ErrorMessage';
import { tokenService, userService } from '../services/api';

const TokenManagement = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('admin');
  const [error, setError] = useState('');

  // Estados para administración de tokens por usuario
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editingLimits, setEditingLimits] = useState({
    limite_diario: '',
    limite_semanal: '',
    limite_mensual: ''
  });

  const headerProps = {
    title: "Gestión de Tokens",
    subtitle: "Monitoreo y administración del uso de tokens",
    children: (
      <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
        <span className="text-white font-bold text-lg">🪙</span>
      </div>
    )
  };

  useEffect(() => {
    if (user?.tipo_usuario?.nombre === 'admin') {
      loadUsersWithTokenUsage();
    }
  }, [user]);

  const loadUsersWithTokenUsage = async () => {
    setLoadingUsers(true);
    setError('');
    try {
      const response = await tokenService.getAllUsersTokenUsage();
      
      // Mapear los datos del backend al formato esperado por el frontend
      const mappedUsers = (response.users || []).map(user => ({
        ...user,
        limits: user.limite_tokens ? {
          daily: user.limite_tokens.limite_diario,
          weekly: user.limite_tokens.limite_semanal,
          monthly: user.limite_tokens.limite_mensual
        } : null,
        // Usar los datos de uso reales que vienen del backend
        usage: user.usage || {
          daily: 0,
          weekly: 0,
          monthly: 0
        }
      }));
      
      setUsers(mappedUsers);
    } catch (error) {
      console.error('Error cargando usuarios con uso de tokens:', error);
      setError('Error al cargar los datos de usuarios');
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleUpdateUserLimits = async (userId) => {
    if (!editingLimits.limite_diario || !editingLimits.limite_semanal || !editingLimits.limite_mensual) {
      setError('Todos los campos son requeridos');
      return;
    }

    try {
      await tokenService.updateUserTokenLimits(userId, {
        limite_diario: parseInt(editingLimits.limite_diario),
        limite_semanal: parseInt(editingLimits.limite_semanal),
        limite_mensual: parseInt(editingLimits.limite_mensual)
      });
      
      setEditingUser(null);
      setEditingLimits({ limite_diario: '', limite_semanal: '', limite_mensual: '' });
      loadUsersWithTokenUsage();
      
      window.dispatchEvent(new CustomEvent('showToast', {
        detail: { message: 'Límites de usuario actualizados correctamente', type: 'success' }
      }));
    } catch (error) {
      console.error('Error actualizando límites:', error);
      setError('Error al actualizar los límites del usuario');
    }
  };

  const formatNumber = (num) => {
    return new Intl.NumberFormat('es-MX').format(num || 0);
  };

  const getUsagePercentage = (used, limit) => {
    if (!limit || limit === 0) return 0;
    return Math.min((used / limit) * 100, 100);
  };

  const getProgressBarColor = (percentage) => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 70) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const renderTokenUsage = () => (
    <div className="space-y-8">
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="flex flex-col items-center space-y-4">
            <LoadingSpinner />
            <p className="text-gray-500">Cargando datos de tokens...</p>
          </div>
        </div>
      ) : error ? (
        <ErrorMessage message={error} />
      ) : (
        <>
          {/* Resumen de uso actual */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Tarjeta Uso Diario */}
            <div className="bg-gradient-to-br from-blue-50 via-blue-100 to-blue-200 rounded-xl p-6 border border-blue-300 shadow-lg hover:shadow-xl transition-shadow duration-300">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-blue-800 flex items-center">
                  <span className="mr-2 text-2xl">📅</span>
                  Uso Diario
                </h3>
                <div className="px-3 py-1 bg-blue-500 text-white text-xs font-medium rounded-full">
                  HOY
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-3xl font-bold text-blue-900">
                    {formatNumber(tokenUsage?.usage?.daily || 0)}
                  </span>
                  <span className="text-sm font-medium text-blue-600 bg-blue-100 px-2 py-1 rounded-lg">
                    / {formatNumber(tokenUsage?.limits?.daily || 0)}
                  </span>
                </div>
                <div className="w-full bg-blue-200 rounded-full h-4 overflow-hidden">
                  <div 
                    className="h-full transition-all duration-700 ease-out bg-gradient-to-r from-blue-500 to-blue-600"
                    style={{ 
                      width: `${getUsagePercentage(tokenUsage?.usage?.daily, tokenUsage?.limits?.daily)}%`
                    }}
                  ></div>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-sm font-semibold text-blue-700">
                    {getUsagePercentage(tokenUsage?.usage?.daily, tokenUsage?.limits?.daily).toFixed(1)}% utilizado
                  </p>
                  <span className="text-xs text-blue-600 bg-white px-2 py-1 rounded-md shadow-sm">
                    Resetea en {24 - new Date().getHours()}h
                  </span>
                </div>
              </div>
            </div>

            {/* Tarjeta Uso Semanal */}
            <div className="bg-gradient-to-br from-purple-50 via-purple-100 to-purple-200 rounded-xl p-6 border border-purple-300 shadow-lg hover:shadow-xl transition-shadow duration-300">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-purple-800 flex items-center">
                  <span className="mr-2 text-2xl">📊</span>
                  Uso Semanal
                </h3>
                <div className="px-3 py-1 bg-purple-500 text-white text-xs font-medium rounded-full">
                  7 DÍAS
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-3xl font-bold text-purple-900">
                    {formatNumber(tokenUsage?.usage?.weekly || 0)}
                  </span>
                  <span className="text-sm font-medium text-purple-600 bg-purple-100 px-2 py-1 rounded-lg">
                    / {formatNumber(tokenUsage?.limits?.weekly || 0)}
                  </span>
                </div>
                <div className="w-full bg-purple-200 rounded-full h-4 overflow-hidden">
                  <div 
                    className="h-full transition-all duration-700 ease-out bg-gradient-to-r from-purple-500 to-purple-600"
                    style={{ 
                      width: `${getUsagePercentage(tokenUsage?.usage?.weekly, tokenUsage?.limits?.weekly)}%`
                    }}
                  ></div>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-sm font-semibold text-purple-700">
                    {getUsagePercentage(tokenUsage?.usage?.weekly, tokenUsage?.limits?.weekly).toFixed(1)}% utilizado
                  </p>
                  <span className="text-xs text-purple-600 bg-white px-2 py-1 rounded-md shadow-sm">
                    Resetea el Lunes
                  </span>
                </div>
              </div>
            </div>

            {/* Tarjeta Uso Mensual */}
            <div className="bg-gradient-to-br from-green-50 via-green-100 to-green-200 rounded-xl p-6 border border-green-300 shadow-lg hover:shadow-xl transition-shadow duration-300">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-green-800 flex items-center">
                  <span className="mr-2 text-2xl">📈</span>
                  Uso Mensual
                </h3>
                <div className="px-3 py-1 bg-green-500 text-white text-xs font-medium rounded-full">
                  30 DÍAS
                </div>
              </div>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-3xl font-bold text-green-900">
                    {formatNumber(tokenUsage?.usage?.monthly || 0)}
                  </span>
                  <span className="text-sm font-medium text-green-600 bg-green-100 px-2 py-1 rounded-lg">
                    / {formatNumber(tokenUsage?.limits?.monthly || 0)}
                  </span>
                </div>
                <div className="w-full bg-green-200 rounded-full h-4 overflow-hidden">
                  <div 
                    className="h-full transition-all duration-700 ease-out bg-gradient-to-r from-green-500 to-green-600"
                    style={{ 
                      width: `${getUsagePercentage(tokenUsage?.usage?.monthly, tokenUsage?.limits?.monthly)}%`
                    }}
                  ></div>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-sm font-semibold text-green-700">
                    {getUsagePercentage(tokenUsage?.usage?.monthly, tokenUsage?.limits?.monthly).toFixed(1)}% utilizado
                  </p>
                  <span className="text-xs text-green-600 bg-white px-2 py-1 rounded-md shadow-sm">
                    Resetea el día 1
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Estadísticas detalladas */}
          {usageStats && (
            <div className="bg-white rounded-xl p-8 border border-gray-200 shadow-lg">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-2xl font-bold text-gray-800 flex items-center">
                  <span className="mr-3 text-3xl">📊</span>
                  Estadísticas Detalladas
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-gradient-to-br from-blue-100 to-blue-200 p-6 rounded-xl border border-blue-300">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm font-bold text-blue-700 uppercase tracking-wide">Total Conversaciones</div>
                    <div className="p-2 bg-blue-500 rounded-lg">
                      <span className="text-white text-lg">💬</span>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-blue-900">{usageStats.totalConversations || 0}</div>
                  <div className="text-xs text-blue-600 mt-1">desde el registro</div>
                </div>
                
                <div className="bg-gradient-to-br from-green-100 to-green-200 p-6 rounded-xl border border-green-300">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm font-bold text-green-700 uppercase tracking-wide">Promedio/Conversación</div>
                    <div className="p-2 bg-green-500 rounded-lg">
                      <span className="text-white text-lg">⚡</span>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-green-900">{formatNumber(usageStats.averageTokensPerConversation || 0)}</div>
                  <div className="text-xs text-green-600 mt-1">tokens por chat</div>
                </div>

                <div className="bg-gradient-to-br from-purple-100 to-purple-200 p-6 rounded-xl border border-purple-300">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm font-bold text-purple-700 uppercase tracking-wide">Tokens Totales</div>
                    <div className="p-2 bg-purple-500 rounded-lg">
                      <span className="text-white text-lg">🎯</span>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-purple-900">
                    {formatNumber(usageStats.totalTokensUsed || 0)}
                  </div>
                  <div className="text-xs text-purple-600 mt-1">acumulados</div>
                </div>

                <div className="bg-gradient-to-br from-orange-100 to-orange-200 p-6 rounded-xl border border-orange-300">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-sm font-bold text-orange-700 uppercase tracking-wide">Eficiencia</div>
                    <div className="p-2 bg-orange-500 rounded-lg">
                      <span className="text-white text-lg">📊</span>
                    </div>
                  </div>
                  <div className="text-3xl font-bold text-orange-900">
                    {tokenUsage?.limits?.daily ? Math.round(((tokenUsage?.usage?.daily || 0) / tokenUsage.limits.daily) * 100) : 0}%
                  </div>
                  <div className="text-xs text-orange-600 mt-1">uso diario</div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );

  const renderTokenAdmin = () => (
    <div className="space-y-8">
      {loadingUsers ? (
        <div className="flex justify-center py-12">
          <div className="flex flex-col items-center space-y-4">
            <LoadingSpinner />
            <p className="text-gray-500">Cargando datos de usuarios...</p>
          </div>
        </div>
      ) : error ? (
        <ErrorMessage message={error} />
      ) : (
        <>
          {/* Header de administración */}
          <div className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 rounded-xl p-8 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold mb-2 flex items-center">
                  <span className="mr-3 text-3xl">⚙️</span>
                  Administración de Límites por Usuario
                </h2>
                <p className="text-lg opacity-90">
                  Configura límites individuales de tokens para cada usuario del sistema
                </p>
              </div>
              <div className="hidden md:block">
                <div className="w-20 h-20 bg-white bg-opacity-20 rounded-full flex items-center justify-center backdrop-blur-sm">
                  <span className="text-3xl">�</span>
                </div>
              </div>
            </div>
          </div>

          {/* Tabla de usuarios con límites */}
          {users && users.length > 0 && (
            <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-lg">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-800 flex items-center">
                  <span className="mr-3 text-2xl">📊</span>
                  Gestión de Límites por Usuario
                </h3>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={loadUsersWithTokenUsage}
                    className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors duration-200"
                    disabled={loadingUsers}
                  >
                    {loadingUsers ? 'Cargando...' : '🔄 Actualizar'}
                  </button>
                  <div className="text-sm text-gray-500">
                    {users.length} usuarios registrados
                  </div>
                </div>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Usuario</th>
                      <th className="text-left py-3 px-4 font-semibold text-gray-700">Tipo</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700">Uso Diario</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700">Uso Semanal</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700">Uso Mensual</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700">Estado</th>
                      <th className="text-center py-3 px-4 font-semibold text-gray-700">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((currentUser) => (
                      <tr key={currentUser.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors duration-200">
                        <td className="py-4 px-4">
                          <div>
                            <div className="font-medium text-gray-900">{currentUser.nombre || 'Sin nombre'}</div>
                            <div className="text-sm text-gray-500">{currentUser.email}</div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                            ${currentUser.tipo_usuario?.nombre === 'admin' ? 'bg-purple-100 text-purple-800' :
                              currentUser.tipo_usuario?.nombre === 'maestro' ? 'bg-blue-100 text-blue-800' :
                              currentUser.tipo_usuario?.nombre === 'alumno' ? 'bg-green-100 text-green-800' :
                              'bg-gray-100 text-gray-800'}`}
                          >
                            {currentUser.tipo_usuario?.nombre || 'Sin tipo'}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <div className="flex flex-col items-center">
                            <span className="font-medium">
                              {formatNumber(currentUser.usage?.daily || 0)}
                            </span>
                            <span className="text-xs text-gray-500">
                              / {formatNumber(currentUser.limits?.daily || 0)}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <div className="flex flex-col items-center">
                            <span className="font-medium">
                              {formatNumber(currentUser.usage?.weekly || 0)}
                            </span>
                            <span className="text-xs text-gray-500">
                              / {formatNumber(currentUser.limits?.weekly || 0)}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-center">
                          <div className="flex flex-col items-center">
                            <span className="font-medium">
                              {formatNumber(currentUser.usage?.monthly || 0)}
                            </span>
                            <span className="text-xs text-gray-500">
                              / {formatNumber(currentUser.limits?.monthly || 0)}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-4 text-center">
                          {currentUser.limits?.daily && currentUser.usage?.daily !== undefined ? (
                            <div className="flex items-center justify-center">
                              <div className={`w-3 h-3 rounded-full ${
                                getUsagePercentage(currentUser.usage.daily, currentUser.limits.daily) > 90 ? 'bg-red-500' :
                                getUsagePercentage(currentUser.usage.daily, currentUser.limits.daily) > 70 ? 'bg-yellow-500' :
                                'bg-green-500'
                              }`}></div>
                              <span className="ml-2 text-sm font-medium">
                                {getUsagePercentage(currentUser.usage.daily, currentUser.limits.daily).toFixed(0)}%
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400 text-sm">Sin datos</span>
                          )}
                        </td>
                        <td className="py-4 px-4 text-center">
                          <button
                            onClick={() => {
                              setEditingUser(currentUser.id);
                              setEditingLimits({
                                limite_diario: currentUser.limits?.daily || '',
                                limite_semanal: currentUser.limits?.weekly || '',
                                limite_mensual: currentUser.limits?.monthly || ''
                              });
                            }}
                            className="bg-blue-500 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm transition-colors duration-200"
                          >
                            ✏️ Editar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Modal de edición de límites */}
          {editingUser && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-white rounded-xl p-6 max-w-md w-full mx-4 shadow-xl">
                <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                  <span className="mr-2">⚙️</span>
                  Editar Límites de Usuario
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      📅 Límite Diario
                    </label>
                    <input
                      type="number"
                      value={editingLimits.limite_diario}
                      onChange={(e) => setEditingLimits(prev => ({ ...prev, limite_diario: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
                      placeholder="5000"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      📊 Límite Semanal
                    </label>
                    <input
                      type="number"
                      value={editingLimits.limite_semanal}
                      onChange={(e) => setEditingLimits(prev => ({ ...prev, limite_semanal: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-colors duration-200"
                      placeholder="25000"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      📈 Límite Mensual
                    </label>
                    <input
                      type="number"
                      value={editingLimits.limite_mensual}
                      onChange={(e) => setEditingLimits(prev => ({ ...prev, limite_mensual: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-colors duration-200"
                      placeholder="100000"
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 mt-6">
                  <button
                    onClick={() => {
                      setEditingUser(null);
                      setEditingLimits({ limite_diario: '', limite_semanal: '', limite_mensual: '' });
                    }}
                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition-colors duration-200"
                  >
                    ❌ Cancelar
                  </button>
                  <button
                    onClick={() => handleUpdateUserLimits(editingUser)}
                    className="px-6 py-2 bg-green-500 hover:bg-green-600 text-white font-medium rounded-lg transition-colors duration-200"
                  >
                    💾 Guardar
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Footer informativo */}
          <div className="bg-gray-100 rounded-lg p-6 border border-gray-200">
            <div className="flex items-center space-x-4">
              <div className="p-2 bg-yellow-500 rounded-lg">
                <span className="text-white text-lg">💡</span>
              </div>
              <div>
                <h4 className="font-medium text-gray-800 mb-1">Límites individuales por usuario</h4>
                <p className="text-sm text-gray-600">
                  Cada usuario tiene ahora límites específicos e individuales. Los cambios son efectivos inmediatamente 
                  y se aplican solo al usuario seleccionado, no a su tipo de usuario.
                </p>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <PageLayout headerProps={headerProps}>
      {/* Solo mostrar contenido de administración para admins */}
      {user?.tipo_usuario?.nombre === 'admin' ? (
        renderTokenAdmin()
      ) : (
        <div className="text-center py-8">
          <span className="text-4xl mb-4 block">🔒</span>
          <h3 className="text-xl font-semibold text-gray-700 mb-2">Acceso Restringido</h3>
          <p className="text-gray-500">Solo los administradores pueden acceder a esta sección.</p>
        </div>
      )}
    </PageLayout>
  );
};

export default TokenManagement;
