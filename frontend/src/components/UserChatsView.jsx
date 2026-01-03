import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { tokenService, conversacionService } from '../services/api';
import PageLayout from './layout/PageLayout';
import LoadingSpinner from './common/LoadingSpinner';
import ErrorMessage from './common/ErrorMessage';
import Button from './common/Button';

const UserChatsView = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [user, setUser] = useState(null);
  const [conversaciones, setConversaciones] = useState([]);
  const [conversacionActual, setConversacionActual] = useState(null);
  const [mensajes, setMensajes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mostrarSidebar, setMostrarSidebar] = useState(true);
  const messagesEndRef = useRef(null);

  // Redirect if not admin
  useEffect(() => {
    if (!isAdmin()) {
      navigate('/dashboard');
      return;
    }
  }, [isAdmin, navigate]);

  // Load user conversations
  useEffect(() => {
    const cargarConversaciones = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await conversacionService.getUserConversaciones(userId);
        setUser(response.user);
        setConversaciones(response.conversaciones || []);
      } catch (error) {
        console.error('Error cargando conversaciones:', error);
        setError('Error al cargar las conversaciones del usuario');
      } finally {
        setLoading(false);
      }
    };

    if (userId && isAdmin()) {
      cargarConversaciones();
    }
  }, [userId, isAdmin]);

  // Retry function
  const retry = () => {
    if (userId && isAdmin()) {
      const cargarConversaciones = async () => {
        try {
          setLoading(true);
          setError(null);
          const response = await conversacionService.getUserConversaciones(userId);
          setUser(response.user);
          setConversaciones(response.conversaciones || []);
        } catch (error) {
          console.error('Error cargando conversaciones:', error);
          setError('Error al cargar las conversaciones del usuario');
        } finally {
          setLoading(false);
        }
      };
      cargarConversaciones();
    }
  };

  // Auto scroll to bottom of messages
  useEffect(() => {
    scrollToBottom();
  }, [mensajes]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Select a conversation to view
  const seleccionarConversacion = async (conversacionId) => {
    try {
      const response = await conversacionService.getUserConversacion(userId, conversacionId);
      setConversacionActual(response.conversacion);
      setMensajes(response.conversacion.mensajes || []);
      setError(null);
    } catch (error) {
      console.error('Error cargando conversación:', error);
      setError('Error al cargar la conversación');
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Función para generar HTML de la conversación
  const generarHTMLConversacion = () => {
    if (!conversacionActual || !mensajes.length) return '';

    const fechaDescarga = new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const mensajesHTML = mensajes.map(mensaje => {
      const esUsuario = mensaje.tipo === 'user';
      const autor = esUsuario ? user?.nombre || 'Usuario' : conversacionActual.agente_ia?.nombre || 'Agente IA';
      const icono = esUsuario ? '👤' : '🤖';
      const colorFondo = esUsuario ? '#3B82F6' : '#F3F4F6';
      const colorTexto = esUsuario ? 'white' : '#1F2937';
      const alineacion = esUsuario ? 'right' : 'left';
      
      return `
        <div style="margin: 20px 0; text-align: ${alineacion};">
          <div style="display: inline-block; max-width: 70%; text-align: left;">
            <div style="font-size: 12px; color: ${esUsuario ? '#3B82F6' : '#7C3AED'}; margin-bottom: 5px; font-weight: 600;">
              ${icono} ${autor}
            </div>
            <div style="
              background-color: ${colorFondo}; 
              color: ${colorTexto}; 
              padding: 12px 16px; 
              border-radius: 12px; 
              ${esUsuario ? 'border-bottom-right-radius: 4px;' : 'border-bottom-left-radius: 4px;'}
              box-shadow: 0 1px 3px rgba(0,0,0,0.1);
              word-wrap: break-word;
            ">
              <div style="white-space: pre-wrap; line-height: 1.5;">
                ${mensaje.contenido.replace(/\n/g, '<br>')}
              </div>
              <div style="font-size: 11px; margin-top: 8px; opacity: 0.7;">
                ${formatDate(mensaje.created_at)}
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Conversación - ${conversacionActual.titulo}</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f8fafc;
            color: #1e293b;
            line-height: 1.6;
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            border-radius: 12px;
            margin-bottom: 30px;
            text-align: center;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        .header h1 {
            margin: 0 0 10px 0;
            font-size: 28px;
            font-weight: 600;
        }
        .header p {
            margin: 5px 0;
            opacity: 0.9;
            font-size: 16px;
        }
        .info-section {
            background: white;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 20px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .info-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 15px;
            margin-top: 15px;
        }
        .info-item {
            padding: 12px;
            background: #f8fafc;
            border-radius: 6px;
            border-left: 4px solid #3B82F6;
        }
        .info-label {
            font-weight: 600;
            color: #374151;
            font-size: 14px;
        }
        .info-value {
            color: #6b7280;
            font-size: 14px;
            margin-top: 2px;
        }
        .messages-container {
            background: white;
            border-radius: 12px;
            padding: 20px;
            min-height: 400px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        .messages-title {
            font-size: 20px;
            font-weight: 600;
            margin-bottom: 20px;
            color: #374151;
            text-align: center;
            padding-bottom: 15px;
            border-bottom: 2px solid #e5e7eb;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding: 20px;
            background: #374151;
            color: white;
            border-radius: 8px;
            font-size: 14px;
        }
        @media print {
            body {
                background-color: white;
            }
            .header {
                background: #667eea !important;
                -webkit-print-color-adjust: exact;
            }
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>📄 ${conversacionActual.titulo}</h1>
        <p><strong>👤 Usuario:</strong> ${user?.nombre} (${user?.email})</p>
        <p><strong>🤖 Agente:</strong> ${conversacionActual.agente_ia?.nombre}</p>
        <p><strong>📅 Descargado:</strong> ${fechaDescarga}</p>
    </div>

    <div class="info-section">
        <h3 style="margin: 0 0 15px 0; color: #374151;">ℹ️ Información de la Conversación</h3>
        <div class="info-grid">
            <div class="info-item">
                <div class="info-label">📊 Total de Mensajes</div>
                <div class="info-value">${mensajes.length} mensajes</div>
            </div>
            <div class="info-item">
                <div class="info-label">📝 Mensajes del Usuario</div>
                <div class="info-value">${mensajes.filter(m => m.tipo === 'user').length} mensajes</div>
            </div>
            <div class="info-item">
                <div class="info-label">🤖 Respuestas del Agente</div>
                <div class="info-value">${mensajes.filter(m => m.tipo === 'assistant').length} respuestas</div>
            </div>
            <div class="info-item">
                <div class="info-label">🕒 Fecha de Inicio</div>
                <div class="info-value">${formatDate(conversacionActual.created_at)}</div>
            </div>
            <div class="info-item">
                <div class="info-label">🔄 Última Actualización</div>
                <div class="info-value">${formatDate(conversacionActual.updated_at)}</div>
            </div>
            <div class="info-item">
                <div class="info-label">👥 Tipo de Usuario</div>
                <div class="info-value">${user?.tipo_usuario?.nombre || 'No especificado'}</div>
            </div>
        </div>
    </div>

    <div class="messages-container">
        <div class="messages-title">💬 Historial de Conversación</div>
        ${mensajesHTML}
    </div>

    <div class="footer">
        <p><strong>Sistema de Chat IA - Psicología</strong></p>
        <p>Conversación exportada el ${fechaDescarga} por administrador</p>
        <p style="margin-top: 10px; font-size: 12px; opacity: 0.8;">
            ⚠️ Este documento contiene información confidencial. Manéjelo con cuidado.
        </p>
    </div>
</body>
</html>
    `;
  };

  // Función para descargar la conversación
  const descargarConversacion = () => {
    if (!conversacionActual || !mensajes.length) {
      alert('No hay conversación seleccionada o mensajes para descargar');
      return;
    }

    const htmlContent = generarHTMLConversacion();
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    
    // Nombre del archivo con fecha y usuario
    const fecha = new Date().toISOString().split('T')[0];
    const nombreArchivo = `Conversacion_${user?.nombre?.replace(/\s+/g, '_')}_${conversacionActual.agente_ia?.nombre?.replace(/\s+/g, '_')}_${fecha}.html`;
    
    link.download = nombreArchivo;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const headerProps = {
    title: user ? `Viendo los chats de ${user.nombre}` : "Chats de Usuario",
    subtitle: user ? `${user.email} - ${user.tipo_usuario?.nombre}` : "",
    backTo: "/users",
    backLabel: "Volver a Usuarios",
    showUserInfo: true,
    children: (
      <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
        <span className="text-white font-bold text-lg">👁️</span>
      </div>
    )
  };

  if (loading) {
    return (
      <PageLayout headerProps={headerProps}>
        <div className="flex justify-center items-center h-64">
          <LoadingSpinner />
        </div>
      </PageLayout>
    );
  }

  if (error) {
    return (
      <PageLayout headerProps={headerProps}>
        <div className="flex flex-col items-center justify-center h-64">
          <ErrorMessage message={error} />
          <Button 
            variant="primary" 
            onClick={retry}
            className="mt-4"
          >
            Reintentar
          </Button>
        </div>
      </PageLayout>
    );
  }

  return (
    <PageLayout headerProps={headerProps}>
      <div className="flex h-[calc(100vh-200px)] bg-white rounded-lg shadow-sm overflow-hidden">
        {/* Sidebar con conversaciones */}
        <div className={`${mostrarSidebar ? 'w-80' : 'w-12'} border-r border-gray-200 flex flex-col transition-all duration-300`}>
          {/* Header del sidebar */}
          <div className="p-4 border-b border-gray-200 bg-gray-50">
            <div className="flex items-center justify-between">
              {mostrarSidebar && (
                <h3 className="text-lg font-medium text-gray-900">
                  Conversaciones ({conversaciones.length})
                </h3>
              )}
              <button
                onClick={() => setMostrarSidebar(!mostrarSidebar)}
                className="p-2 hover:bg-gray-200 rounded-md transition-colors"
                title={mostrarSidebar ? "Ocultar sidebar" : "Mostrar sidebar"}
              >
                {mostrarSidebar ? '◀️' : '▶️'}
              </button>
            </div>
          </div>

          {/* Lista de conversaciones */}
          {mostrarSidebar && (
            <div className="flex-1 overflow-y-auto">
              {conversaciones.length === 0 ? (
                <div className="p-4 text-center text-gray-500">
                  <div className="mb-2">💬</div>
                  <p className="font-medium">Este usuario no tiene conversaciones</p>
                  <p className="text-sm mt-1">Aún no ha iniciado ningún chat con los agentes de IA</p>
                </div>
              ) : (
                <div className="space-y-1 p-2">
                  {conversaciones.map((conversacion) => (
                    <div
                      key={conversacion.id}
                      onClick={() => seleccionarConversacion(conversacion.id)}
                      className={`p-3 rounded-lg cursor-pointer transition-colors ${
                        conversacionActual?.id === conversacion.id
                          ? 'bg-blue-50 border border-blue-200'
                          : 'hover:bg-gray-50 border border-transparent'
                      }`}
                    >
                      <div className="flex items-start space-x-3">
                        <div className="flex-shrink-0">
                          <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-blue-600 font-medium text-sm">
                              {conversacion.agente_ia?.nombre?.charAt(0) || 'IA'}
                            </span>
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <h4 className="text-sm font-medium text-gray-900 truncate">
                              {conversacion.titulo}
                            </h4>
                            <span className="text-xs text-gray-500">
                              {conversacion._count?.mensajes || 0}
                            </span>
                          </div>
                          <p className="text-xs text-gray-600 mt-1">
                            {conversacion.agente_ia?.nombre}
                          </p>
                          <p className="text-xs text-gray-400 mt-1">
                            {formatDate(conversacion.updated_at)}
                          </p>
                          {conversacion.mensajes?.[0] && (
                            <p className="text-xs text-gray-500 mt-1 truncate">
                              {conversacion.mensajes[0].contenido.substring(0, 100)}...
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Área principal del chat */}
        <div className="flex-1 flex flex-col">
          {conversacionActual ? (
            <>
              {/* Header de la conversación */}
              <div className="p-4 border-b border-gray-200 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                      <span className="text-blue-600 font-medium">
                        {conversacionActual.agente_ia?.nombre?.charAt(0) || 'IA'}
                      </span>
                    </div>
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">
                        {conversacionActual.titulo}
                      </h3>
                      <p className="text-sm text-gray-600">
                        Agente: {conversacionActual.agente_ia?.nombre}
                      </p>
                    </div>
                  </div>
                  
                  {/* Botón de descarga */}
                  <Button
                    variant="secondary"
                    onClick={descargarConversacion}
                    className="flex items-center space-x-2 bg-green-50 hover:bg-green-100 text-green-700 border-green-200"
                    disabled={!mensajes.length}
                  >
                    <span>📥</span>
                    <span>Descargar Chat</span>
                  </Button>
                </div>
                
                {/* Leyenda visual */}
                <div className="mt-3 flex items-center justify-center space-x-6 text-xs">
                  <div className="flex items-center space-x-2 bg-blue-50 px-3 py-1 rounded-full border border-blue-200">
                    <div className="w-5 h-5 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">👤</span>
                    </div>
                    <span className="text-blue-700 font-medium">Usuario: {user?.nombre}</span>
                  </div>
                  <div className="flex items-center space-x-2 bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
                    <div className="w-5 h-5 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">🤖</span>
                    </div>
                    <span className="text-purple-700 font-medium">Agente: {conversacionActual.agente_ia?.nombre}</span>
                  </div>
                </div>
                
                <div className="mt-2 text-xs text-gray-500 bg-yellow-50 border border-yellow-200 rounded p-2">
                  ⚠️ <strong>Modo visualización:</strong> Solo puedes ver los mensajes, no interactuar
                </div>
              </div>

              {/* Área de mensajes */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {mensajes.map((mensaje) => (
                  <div
                    key={mensaje.id}
                    className={`flex ${mensaje.tipo === 'user' ? 'justify-end' : 'justify-start'} items-start space-x-3`}
                  >
                    {/* Avatar del agente (lado izquierdo) */}
                    {mensaje.tipo !== 'user' && (
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-full flex items-center justify-center shadow-sm">
                          <span className="text-white text-sm font-bold">🤖</span>
                        </div>
                      </div>
                    )}
                    
                    <div className="flex flex-col max-w-[70%]">
                      {/* Etiqueta de identificación */}
                      <div className={`text-xs font-medium mb-1 ${
                        mensaje.tipo === 'user' 
                          ? 'text-blue-600 text-right' 
                          : 'text-purple-600 text-left'
                      }`}>
                        {mensaje.tipo === 'user' ? (
                          <span className="flex items-center justify-end space-x-1">
                            <span>👤</span>
                            <span>{user?.nombre || 'Usuario'}</span>
                          </span>
                        ) : (
                          <span className="flex items-center space-x-1">
                            <span>🤖</span>
                            <span>{conversacionActual.agente_ia?.nombre || 'Agente IA'}</span>
                          </span>
                        )}
                      </div>
                      
                      {/* Contenido del mensaje */}
                      <div
                        className={`p-3 rounded-lg shadow-sm ${
                          mensaje.tipo === 'user'
                            ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-br-sm'
                            : 'bg-gradient-to-r from-gray-50 to-gray-100 text-gray-900 border border-gray-200 rounded-bl-sm'
                        }`}
                      >
                        <div className="whitespace-pre-wrap break-words">
                          {mensaje.contenido}
                        </div>
                        <div
                          className={`text-xs mt-2 ${
                            mensaje.tipo === 'user' ? 'text-blue-100' : 'text-gray-500'
                          }`}
                        >
                          {formatDate(mensaje.created_at)}
                        </div>
                      </div>
                    </div>

                    {/* Avatar del usuario (lado derecho) */}
                    {mensaje.tipo === 'user' && (
                      <div className="flex-shrink-0">
                        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center shadow-sm">
                          <span className="text-white text-sm font-bold">👤</span>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Footer con información */}
              <div className="p-4 border-t border-gray-200 bg-gray-50">
                <div className="text-center text-sm text-gray-500">
                  📖 Modo solo lectura - No puedes enviar mensajes en esta vista
                </div>
              </div>
            </>
          ) : (
            /* Estado inicial sin conversación seleccionada */
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-gray-400 text-2xl">💬</span>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  Selecciona una conversación
                </h3>
                <p className="text-gray-500">
                  Elige una conversación de la lista para ver los mensajes
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageLayout>
  );
};

export default UserChatsView;
