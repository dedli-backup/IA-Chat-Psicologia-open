import React, { useState, useEffect } from 'react';
import Card from './common/Card';
import LoadingSpinner from './common/LoadingSpinner';
import ErrorMessage from './common/ErrorMessage';
import Button from './common/Button';
import api from '../services/api';

const AdminTokenManagement = () => {
  const [tokenLimits, setTokenLimits] = useState([]);
  const [tokenUsage, setTokenUsage] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editingLimit, setEditingLimit] = useState(null);
  const [usageTimeframe, setUsageTimeframe] = useState('daily');

  useEffect(() => {
    fetchTokenLimits();
    fetchTokenUsage();
  }, [usageTimeframe]);

  const fetchTokenLimits = async () => {
    try {
      const response = await api.get('/admin/token-limits');
      setTokenLimits(response.data.tokenLimits);
    } catch (error) {
      console.error('Error fetching token limits:', error);
      setError('Error al cargar los límites de tokens');
    }
  };

  const fetchTokenUsage = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/admin/token-usage?timeframe=${usageTimeframe}&limit=20`);
      setTokenUsage(response.data.usage);
    } catch (error) {
      console.error('Error fetching token usage:', error);
      setError('Error al cargar el uso de tokens');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateLimit = async (limitId, updates) => {
    try {
      await api.put(`/admin/token-limits/${limitId}`, updates);
      setEditingLimit(null);
      fetchTokenLimits();
    } catch (error) {
      console.error('Error updating token limit:', error);
      setError('Error al actualizar los límites');
    }
  };

  const formatNumber = (num) => {
    return new Intl.NumberFormat().format(num);
  };

  const EditLimitForm = ({ limit, onSave, onCancel }) => {
    const [formData, setFormData] = useState({
      limite_diario: limit.limite_diario,
      limite_semanal: limit.limite_semanal,
      limite_mensual: limit.limite_mensual,
      activo: limit.activo
    });

    const handleSubmit = (e) => {
      e.preventDefault();
      onSave(limit.id, formData);
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">Límite Diario</label>
            <input
              type="number"
              value={formData.limite_diario}
              onChange={(e) => setFormData(prev => ({ ...prev, limite_diario: parseInt(e.target.value) }))}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Límite Semanal</label>
            <input
              type="number"
              value={formData.limite_semanal}
              onChange={(e) => setFormData(prev => ({ ...prev, limite_semanal: parseInt(e.target.value) }))}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700">Límite Mensual</label>
            <input
              type="number"
              value={formData.limite_mensual}
              onChange={(e) => setFormData(prev => ({ ...prev, limite_mensual: parseInt(e.target.value) }))}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            />
          </div>
        </div>
        <div className="flex items-center">
          <input
            type="checkbox"
            checked={formData.activo}
            onChange={(e) => setFormData(prev => ({ ...prev, activo: e.target.checked }))}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <label className="ml-2 block text-sm text-gray-900">Activo</label>
        </div>
        <div className="flex space-x-2">
          <Button type="submit">Guardar</Button>
          <Button type="button" variant="secondary" onClick={onCancel}>Cancelar</Button>
        </div>
      </form>
    );
  };

  if (loading && tokenLimits.length === 0) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">Gestión de Tokens</h2>
        <button
          onClick={() => {
            fetchTokenLimits();
            fetchTokenUsage();
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Actualizar
        </button>
      </div>

      {error && <ErrorMessage message={error} />}

      {/* Token Limits Management */}
      <Card>
        <div className="p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Límites por Tipo de Usuario</h3>
          <div className="space-y-4">
            {tokenLimits.map(limit => (
              <div key={limit.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h4 className="font-medium text-gray-900">{limit.tipo_usuario.nombre}</h4>
                    <p className="text-sm text-gray-600">{limit.tipo_usuario.descripcion}</p>
                    
                    {editingLimit === limit.id ? (
                      <div className="mt-4">
                        <EditLimitForm
                          limit={limit}
                          onSave={handleUpdateLimit}
                          onCancel={() => setEditingLimit(null)}
                        />
                      </div>
                    ) : (
                      <div className="mt-3 grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <span className="font-medium">Diario:</span>
                          <span className="ml-1">{formatNumber(limit.limite_diario)}</span>
                        </div>
                        <div>
                          <span className="font-medium">Semanal:</span>
                          <span className="ml-1">{formatNumber(limit.limite_semanal)}</span>
                        </div>
                        <div>
                          <span className="font-medium">Mensual:</span>
                          <span className="ml-1">{formatNumber(limit.limite_mensual)}</span>
                        </div>
                        <div>
                          <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${
                            limit.activo ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {limit.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                  {editingLimit !== limit.id && (
                    <button
                      onClick={() => setEditingLimit(limit.id)}
                      className="ml-4 text-blue-600 hover:text-blue-700 text-sm font-medium"
                    >
                      Editar
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* Token Usage Statistics */}
      <Card>
        <div className="p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Uso de Tokens por Usuario</h3>
            <select
              value={usageTimeframe}
              onChange={(e) => setUsageTimeframe(e.target.value)}
              className="rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500"
            >
              <option value="daily">Hoy</option>
              <option value="weekly">Esta semana</option>
              <option value="monthly">Este mes</option>
            </select>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : tokenUsage.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No hay datos de uso para este período</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Usuario
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tipo
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Dependencia
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tokens Entrada
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tokens Salida
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Solicitudes
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {tokenUsage.map((usage, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {usage.usuario.nombre}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {usage.usuario.tipo_usuario.nombre}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {usage.usuario.dependencia?.nombre || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatNumber(usage._sum.tokens_entrada || 0)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatNumber(usage._sum.tokens_salida || 0)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {formatNumber(usage._sum.tokens_total || 0)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {usage._count.id}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default AdminTokenManagement;
