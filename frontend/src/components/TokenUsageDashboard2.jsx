import React, { useState, useEffect } from 'react';
import Card from './common/Card';
import LoadingSpinner from './common/LoadingSpinner';
import ErrorMessage from './common/ErrorMessage';
import api from '../services/api';

const TokenUsageDashboard = () => {
  const [tokenUsage, setTokenUsage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchTokenUsage();
  }, []);

  const fetchTokenUsage = async () => {
    try {
      setLoading(true);
      const response = await api.get('/chat/token-usage');
      setTokenUsage(response.data);
    } catch (error) {
      console.error('Error fetching token usage:', error);
      setError('Error al cargar el uso de tokens');
    } finally {
      setLoading(false);
    }
  };

  const getUsagePercentage = (current, limit) => {
    return Math.min((current / limit) * 100, 100);
  };

  const getUsageColor = (percentage) => {
    if (percentage >= 90) return 'text-red-600 bg-red-100';
    if (percentage >= 75) return 'text-yellow-600 bg-yellow-100';
    return 'text-green-600 bg-green-100';
  };

  const formatNumber = (num) => {
    return new Intl.NumberFormat().format(num);
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Uso de Tokens</h2>
        <button
          onClick={fetchTokenUsage}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Actualizar
        </button>
      </div>

      {error && <ErrorMessage message={error} />}

      {tokenUsage && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Daily Usage */}
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Uso Diario</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Tokens utilizados:</span>
                  <span className="font-semibold">
                    {formatNumber(tokenUsage.currentUsage.daily)} / {formatNumber(tokenUsage.limits.daily)}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${
                      getUsagePercentage(tokenUsage.currentUsage.daily, tokenUsage.limits.daily) >= 90
                        ? 'bg-red-500'
                        : getUsagePercentage(tokenUsage.currentUsage.daily, tokenUsage.limits.daily) >= 75
                        ? 'bg-yellow-500'
                        : 'bg-green-500'
                    }`}
                    style={{
                      width: `${getUsagePercentage(tokenUsage.currentUsage.daily, tokenUsage.limits.daily)}%`
                    }}
                  ></div>
                </div>
                <div className="text-center">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${getUsageColor(
                      getUsagePercentage(tokenUsage.currentUsage.daily, tokenUsage.limits.daily)
                    )}`}
                  >
                    {getUsagePercentage(tokenUsage.currentUsage.daily, tokenUsage.limits.daily).toFixed(1)}% usado
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Weekly Usage */}
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Uso Semanal</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Tokens utilizados:</span>
                  <span className="font-semibold">
                    {formatNumber(tokenUsage.currentUsage.weekly)} / {formatNumber(tokenUsage.limits.weekly)}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${
                      getUsagePercentage(tokenUsage.currentUsage.weekly, tokenUsage.limits.weekly) >= 90
                        ? 'bg-red-500'
                        : getUsagePercentage(tokenUsage.currentUsage.weekly, tokenUsage.limits.weekly) >= 75
                        ? 'bg-yellow-500'
                        : 'bg-green-500'
                    }`}
                    style={{
                      width: `${getUsagePercentage(tokenUsage.currentUsage.weekly, tokenUsage.limits.weekly)}%`
                    }}
                  ></div>
                </div>
                <div className="text-center">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${getUsageColor(
                      getUsagePercentage(tokenUsage.currentUsage.weekly, tokenUsage.limits.weekly)
                    )}`}
                  >
                    {getUsagePercentage(tokenUsage.currentUsage.weekly, tokenUsage.limits.weekly).toFixed(1)}% usado
                  </span>
                </div>
              </div>
            </div>
          </Card>

          {/* Monthly Usage */}
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Uso Mensual</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Tokens utilizados:</span>
                  <span className="font-semibold">
                    {formatNumber(tokenUsage.currentUsage.monthly)} / {formatNumber(tokenUsage.limits.monthly)}
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-300 ${
                      getUsagePercentage(tokenUsage.currentUsage.monthly, tokenUsage.limits.monthly) >= 90
                        ? 'bg-red-500'
                        : getUsagePercentage(tokenUsage.currentUsage.monthly, tokenUsage.limits.monthly) >= 75
                        ? 'bg-yellow-500'
                        : 'bg-green-500'
                    }`}
                    style={{
                      width: `${getUsagePercentage(tokenUsage.currentUsage.monthly, tokenUsage.limits.monthly)}%`
                    }}
                  ></div>
                </div>
                <div className="text-center">
                  <span
                    className={`px-2 py-1 rounded-full text-xs font-medium ${getUsageColor(
                      getUsagePercentage(tokenUsage.currentUsage.monthly, tokenUsage.limits.monthly)
                    )}`}
                  >
                    {getUsagePercentage(tokenUsage.currentUsage.monthly, tokenUsage.limits.monthly).toFixed(1)}% usado
                  </span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Usage Information */}
      {tokenUsage && (
        <Card>
          <div className="p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Información sobre Tokens</h3>
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                    <span className="text-blue-600 text-sm font-semibold">i</span>
                  </div>
                </div>
                <div className="ml-3">
                  <h4 className="text-sm font-medium text-blue-900">¿Qué son los tokens?</h4>
                  <div className="mt-2 text-sm text-blue-700">
                    <p>
                      Los tokens son unidades de medida utilizadas por los modelos de IA para procesar texto. 
                      Aproximadamente 1 token equivale a 4 caracteres en español.
                    </p>
                    <p className="mt-1">
                      Cada mensaje que envías y cada respuesta que recibes consume tokens, los cuales se cuentan 
                      hacia tus límites diarios, semanales y mensuales.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export default TokenUsageDashboard;
