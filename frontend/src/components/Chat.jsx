import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { conversacionService, chatService, agentService } from '../services/api';
import PageLayout from './layout/PageLayout';
import LoadingSpinner from './common/LoadingSpinner';
import ErrorMessage from './common/ErrorMessage';
import Button from './common/Button';

// Componente de lista de conversaciones
const ListaConversaciones = ({ 
  conversaciones, 
  agentes, 
  seleccionarConversacion, 
  crearConversacion, 
  eliminarConversacion 
}) => (
  <div className="h-full bg-gray-50 flex flex-col">
    {/* Header de la lista */}
    <div className="p-4 bg-white border-b border-gray-200 shadow-sm">
      <h3 className="font-semibold text-gray-800 mb-4">Conversaciones</h3>
      
      {/* Dropdown para crear nueva conversación */}
      <div className="relative">
        <select
          onChange={(e) => e.target.value && crearConversacion(parseInt(e.target.value))}
          value=""
          className="w-full p-3 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">+ Nueva conversación</option>
          {agentes.map(agente => (
            <option key={agente.id} value={agente.id}>
              {agente.avatar} {agente.nombre}
            </option>
          ))}
        </select>
      </div>
    </div>

    {/* Lista de conversaciones */}
    <div className="flex-1 overflow-y-auto">
      {conversaciones.map(conversacion => (
        <div
          key={conversacion.id}
          className="p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-100 transition-colors active:bg-gray-200 flex items-center space-x-3"
          onClick={() => seleccionarConversacion(conversacion.id)}
        >
          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-2xl">{conversacion.agente_ia.avatar}</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-start">
              <div className="font-medium text-gray-800 truncate">
                {conversacion.agente_ia.nombre}
              </div>
              <div className="text-xs text-gray-400 ml-2">
                {new Date(conversacion.updated_at).toLocaleDateString()}
              </div>
            </div>
            <div className="text-sm text-gray-600 truncate">
              {conversacion.titulo}
            </div>
            {conversacion.mensajes?.[0] && (
              <div className="text-sm text-gray-500 truncate mt-1">
                {conversacion.mensajes[0].contenido}
              </div>
            )}
          </div>
          <div className="flex flex-col items-end space-y-1">
            <button
              onClick={(e) => {
                e.stopPropagation();
                eliminarConversacion(conversacion.id);
              }}
              className="text-red-400 hover:text-red-600 p-1"
            >
              🗑️
            </button>
          </div>
        </div>
      ))}
      
      {conversaciones.length === 0 && (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center p-8">
            <div className="text-6xl mb-4">💬</div>
            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              No hay conversaciones
            </h3>
            <p className="text-gray-500">
              Crea una nueva conversación para empezar a chatear con la IA
            </p>
          </div>
        </div>
      )}
    </div>
  </div>
);

// Componente del chat actual
const ChatActual = ({ 
  conversacionActual, 
  mensajes, 
  nuevoMensaje, 
  setNuevoMensaje, 
  enviarMensaje, 
  enviando, 
  tokenLimitError, 
  volverALista, 
  messagesEndRef 
}) => (
  <div className="h-full bg-white flex flex-col">
    {/* Header del chat con botón de volver en móvil */}
    <div className="p-4 border-b border-gray-200 bg-white shadow-sm">
      <div className="flex items-center space-x-3">
        <button
          onClick={volverALista}
          className="lg:hidden p-2 hover:bg-gray-100 rounded-full transition-colors"
        >
          ←
        </button>
        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
          <span className="text-xl">{conversacionActual?.agente_ia.avatar}</span>
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-gray-800">
            {conversacionActual?.agente_ia.nombre}
          </h3>
          <p className="text-sm text-gray-500 truncate">
            {conversacionActual?.agente_ia.descripcion}
          </p>
        </div>
      </div>
    </div>

    {/* Área de mensajes */}
    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
      {mensajes.map((mensaje, index) => (
        <div
          key={mensaje.id || index}
          className={`flex ${mensaje.tipo === 'user' ? 'justify-end' : 'justify-start'}`}
        >
          <div
            className={`max-w-[85%] p-3 rounded-2xl shadow-sm ${
              mensaje.tipo === 'user'
                ? 'bg-blue-500 text-white rounded-br-md'
                : 'bg-white text-gray-800 rounded-bl-md'
            }`}
          >
            <div className="whitespace-pre-wrap text-sm leading-relaxed">
              {mensaje.contenido}
            </div>
            <div className={`text-xs mt-1 ${mensaje.tipo === 'user' ? 'text-blue-100' : 'text-gray-500'}`}>
              {new Date(mensaje.created_at).toLocaleTimeString()}
            </div>
          </div>
        </div>
      ))}
      
      {enviando && (
        <div className="flex justify-start">
          <div className="bg-white p-3 rounded-2xl rounded-bl-md shadow-sm">
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
              <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
            </div>
          </div>
        </div>
      )}
      
      <div ref={messagesEndRef} />
    </div>

    {/* Formulario de envío */}
    <div className="p-4 border-t border-gray-200 bg-white">
      <form onSubmit={enviarMensaje} className="flex space-x-3 items-end">
        <div className="flex-1">
          <input
            type="text"
            value={nuevoMensaje}
            onChange={(e) => setNuevoMensaje(e.target.value)}
            placeholder={tokenLimitError ? "Límite de tokens alcanzado..." : "Escribe tu mensaje..."}
            className={`w-full p-3 border rounded-2xl focus:outline-none focus:ring-2 text-sm ${
              tokenLimitError 
                ? 'border-red-300 bg-red-50 text-red-700 placeholder-red-400 cursor-not-allowed' 
                : 'border-gray-300 focus:ring-blue-500'
            }`}
            disabled={enviando || tokenLimitError}
          />
        </div>
        <Button
          type="submit"
          disabled={!nuevoMensaje.trim() || enviando || tokenLimitError}
          variant="especial"
          className={`rounded-full p-3 w-12 h-12 flex items-center justify-center ${
            tokenLimitError ? 'opacity-50 cursor-not-allowed' : ''
          }`}
        >
          {enviando ? '⏳' : tokenLimitError ? '🚫' : '📤'}
        </Button>
      </form>
    </div>
  </div>
);

const Chat = () => {
  const { user } = useAuth();
  const [agentes, setAgentes] = useState([]);
  const [conversaciones, setConversaciones] = useState([]);
  const [conversacionActual, setConversacionActual] = useState(null);
  const [mensajes, setMensajes] = useState([]);
  const [nuevoMensaje, setNuevoMensaje] = useState('');
  const [loading, setLoading] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [tokenLimitError, setTokenLimitError] = useState(null);
  const [mostrarSidebar, setMostrarSidebar] = useState(true);
  const [vistaMovil, setVistaMovil] = useState('lista'); // 'lista' o 'chat'
  const [tokenUsage, setTokenUsage] = useState(null);
  const messagesEndRef = useRef(null);

  const headerProps = {
    title: "Chat con IA",
    subtitle: "Conversaciones con agentes especializados",
    children: (
      <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
        <span className="text-white font-bold text-lg">💬</span>
      </div>
    )
  };

  // Cargar datos iniciales
  useEffect(() => {
    const cargarDatos = async () => {
      try {
        setLoading(true);
        const [agentesResponse, conversacionesResponse] = await Promise.all([
          chatService.getAgentesDisponibles(),
          conversacionService.getConversaciones()
        ]);
        
        setAgentes(agentesResponse.agentes || []);
        setConversaciones(conversacionesResponse.conversaciones || []);
      } catch (error) {
        console.error('Error cargando datos:', error);
        setError('Error al cargar los datos del chat');
      } finally {
        setLoading(false);
      }
    };

    cargarDatos();
  }, []);

  // Scroll automático al final de los mensajes
  useEffect(() => {
    scrollToBottom();
  }, [mensajes]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Crear nueva conversación
  const crearConversacion = async (agenteId) => {
    try {
      const agente = agentes.find(a => a.id === agenteId);
      const response = await conversacionService.createConversacion({
        agente_id: agenteId,
        titulo: `Chat con ${agente?.nombre || 'Agente'}`
      });

      const nuevaConversacion = response.conversacion;
      setConversaciones(prev => [nuevaConversacion, ...prev]);
      seleccionarConversacion(nuevaConversacion.id);
    } catch (error) {
      console.error('Error creando conversación:', error);
      setError('Error al crear la conversación');
    }
  };

  // Función para volver a la lista en móvil
  const volverALista = () => {
    setVistaMovil('lista');
    setConversacionActual(null);
    setMensajes([]);
  };

  // Seleccionar conversación
  const seleccionarConversacion = async (conversacionId) => {
    try {
      const response = await conversacionService.getConversacion(conversacionId);
      setConversacionActual(response.conversacion);
      setMensajes(response.conversacion.mensajes || []);
      setError(null);
      // En móvil, cambiar a vista de chat
      setVistaMovil('chat');
    } catch (error) {
      console.error('Error cargando conversación:', error);
      setError('Error al cargar la conversación');
    }
  };

  // Enviar mensaje
  const enviarMensaje = async (e) => {
    e.preventDefault();
    if (!nuevoMensaje.trim() || !conversacionActual || enviando) return;
    
    // Clear previous errors
    setError(null);
    setTokenLimitError(null);

    const mensajeTexto = nuevoMensaje.trim();
    setNuevoMensaje('');
    setEnviando(true);

    // Agregar mensaje del usuario inmediatamente
    const mensajeUsuario = {
      id: Date.now(),
      contenido: mensajeTexto,
      tipo: 'user',
      created_at: new Date().toISOString()
    };
    setMensajes(prev => [...prev, mensajeUsuario]);

    try {
      const response = await chatService.sendMessage(conversacionActual.id, mensajeTexto);
      
      // Update token usage if provided in response
      if (response.tokenUsage) {
        setTokenUsage(response.tokenUsage);
      }
      
      // Agregar respuesta del asistente
      const mensajeAsistente = {
        id: response.mensaje_id,
        contenido: response.response,
        tipo: 'assistant',
        created_at: response.timestamp
      };
      setMensajes(prev => [...prev, mensajeAsistente]);

    } catch (error) {
      console.error('Error enviando mensaje:', error);
      
      // Check if it's a token limit error
      if (error.response?.status === 429) {
        const errorData = error.response.data;
        setTokenLimitError({
          message: errorData.message,
          currentUsage: errorData.currentUsage,
          limits: errorData.limits
        });
        setError(null); // Clear general error
      } else {
        setError('Error al enviar el mensaje');
        setTokenLimitError(null); // Clear token limit error
      }
      
      // Remover el mensaje del usuario si falló
      setMensajes(prev => prev.filter(m => m.id !== mensajeUsuario.id));
    } finally {
      setEnviando(false);
    }
  };

  // Eliminar conversación
  const eliminarConversacion = async (conversacionId) => {
    if (!confirm('¿Estás seguro de que quieres eliminar esta conversación?')) return;

    try {
      await conversacionService.deleteConversacion(conversacionId);
      setConversaciones(prev => prev.filter(c => c.id !== conversacionId));
      
      if (conversacionActual?.id === conversacionId) {
        setConversacionActual(null);
        setMensajes([]);
      }
    } catch (error) {
      console.error('Error eliminando conversación:', error);
      setError('Error al eliminar la conversación');
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <PageLayout headerProps={headerProps}>
      <div className="h-[calc(100vh-12rem)] bg-white rounded-lg shadow-lg overflow-hidden">
        
        {/* Vista para desktop */}
        <div className="hidden lg:flex h-full">
          {/* Sidebar - Lista de conversaciones */}
          <div className={`${mostrarSidebar ? 'w-80' : 'w-0'} transition-all duration-300 bg-gray-50 border-r border-gray-200 flex flex-col overflow-hidden`}>
            <ListaConversaciones 
              conversaciones={conversaciones}
              agentes={agentes}
              seleccionarConversacion={seleccionarConversacion}
              crearConversacion={crearConversacion}
              eliminarConversacion={eliminarConversacion}
            />
          </div>

          {/* Área principal del chat */}
          <div className="flex-1 flex flex-col">
            {!mostrarSidebar && (
              <div className="p-2 border-b">
                <Button
                  onClick={() => setMostrarSidebar(true)}
                  variant="secondary"
                >
                  ☰ Conversaciones
                </Button>
              </div>
            )}

            {conversacionActual ? (
              <ChatActual 
                conversacionActual={conversacionActual}
                mensajes={mensajes}
                nuevoMensaje={nuevoMensaje}
                setNuevoMensaje={setNuevoMensaje}
                enviarMensaje={enviarMensaje}
                enviando={enviando}
                tokenLimitError={tokenLimitError}
                volverALista={volverALista}
                messagesEndRef={messagesEndRef}
              />
            ) : (
              /* Pantalla de bienvenida */
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-6xl mb-4">🤖</div>
                  <h3 className="text-xl font-semibold text-gray-800 mb-2">
                    ¡Hola, {user?.nombre}!
                  </h3>
                  <p className="text-gray-500 mb-4">
                    Selecciona una conversación o crea una nueva para empezar a chatear
                  </p>
                  {agentes.length === 0 && (
                    <p className="text-sm text-orange-500">
                      ⚠️ No tienes agentes asignados. Contacta al administrador.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Vista para móvil */}
        <div className="lg:hidden h-full">
          {vistaMovil === 'lista' ? (
            <ListaConversaciones 
              conversaciones={conversaciones}
              agentes={agentes}
              seleccionarConversacion={seleccionarConversacion}
              crearConversacion={crearConversacion}
              eliminarConversacion={eliminarConversacion}
            />
          ) : (
            conversacionActual && (
              <ChatActual 
                conversacionActual={conversacionActual}
                mensajes={mensajes}
                nuevoMensaje={nuevoMensaje}
                setNuevoMensaje={setNuevoMensaje}
                enviarMensaje={enviarMensaje}
                enviando={enviando}
                tokenLimitError={tokenLimitError}
                volverALista={volverALista}
                messagesEndRef={messagesEndRef}
              />
            )
          )}
        </div>
      </div>

      {error && (
        <div className="mt-4">
          <ErrorMessage>{error}</ErrorMessage>
        </div>
      )}

      {tokenLimitError && (
        <div className="mt-4">
          <div className="bg-red-50 border-l-4 border-red-400 p-4 rounded-r-lg shadow-lg">
            <div className="flex items-start">
              <div className="flex-shrink-0">
                <span className="text-2xl">🚫</span>
              </div>
              <div className="ml-3 flex-1">
                <h3 className="text-lg font-medium text-red-800 mb-2">
                  Límite de Tokens Alcanzado
                </h3>
                <p className="text-red-700 mb-3">
                  Has alcanzado tu límite de tokens. Espera a que se renueven o contacta al administrador.
                </p>
                
                <div className="flex justify-end">
                  <button
                    onClick={() => setTokenLimitError(null)}
                    className="text-red-600 hover:text-red-800 font-medium text-sm underline"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </PageLayout>
  );
};

export default Chat;
