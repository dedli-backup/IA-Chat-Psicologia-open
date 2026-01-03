import { useState, useRef, useEffect } from 'react';
import { chatService } from '../../services/api';
import LoadingSpinner from '../common/LoadingSpinner';
import ErrorMessage from '../common/ErrorMessage';

const ChatInterface = ({ user }) => {
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  
  // Estados principales
  const [agentesDisponibles, setAgentesDisponibles] = useState([]);
  const [activeAgentId, setActiveAgentId] = useState(null);
  const [chatMessages, setChatMessages] = useState({});
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true); // ✅ Separate loading for initial load
  const [isSendingMessage, setIsSendingMessage] = useState(false); // ✅ New state for message sending
  const [error, setError] = useState(null);

  // Cargar agentes disponibles para el usuario
  useEffect(() => {
    const loadAgents = async () => {
      try {
        console.log('🔄 Loading agents...');
        setIsInitialLoading(true);
        
        const response = await chatService.getAvailableAgents();
        console.log('📦 Agents response:', response);
        
        if (response.success && response.agentes) {
          console.log('✅ Agents loaded:', response.agentes);
          const formattedAgents = response.agentes.map(agente => ({
            id: agente.id.toString(),
            nombre: agente.nombre,
            descripcion: agente.descripcion,
            avatar: agente.avatar || '🤖'
          }));
          
          setAgentesDisponibles(formattedAgents);
          
          if (!activeAgentId && formattedAgents.length > 0) {
            setActiveAgentId(formattedAgents[0].id);
          }
        }
      } catch (error) {
        console.error('❌ Error loading agents:', error);
        setError('Error cargando agentes disponibles');
      } finally {
        setIsInitialLoading(false); // ✅ Only for initial loading
      }
    };

    loadAgents();
  }, []);

  // Auto scroll cuando hay nuevos mensajes
  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ 
        behavior: "smooth",
        block: "end"
      });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages, isTyping]);

  // Cambiar de agente
  const switchAgent = (agentId) => {
    setActiveAgentId(agentId);
    setInputMessage('');
    setIsTyping(false);
    setError(null);
  };

  // ✅ Improved: Send message with typing bubble
  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isSendingMessage || !activeAgentId) return;

    const messageContent = inputMessage.trim();
    setInputMessage('');
    setIsSendingMessage(true); // ✅ Track message sending state
    setError(null);

    console.log('🔍 Sending message data:', {
      message: messageContent,
      activeAgentId,
      agenteId: activeAgentId
    });

    // Add user message immediately
    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: messageContent,
      timestamp: new Date(),
    };

    setChatMessages(prev => ({
      ...prev,
      [activeAgentId]: [...(prev[activeAgentId] || []), userMessage]
    }));

    // ✅ Show typing indicator immediately after user message
    setIsTyping(true);

    try {
      // Get conversation history for context
      const conversationHistory = chatMessages[activeAgentId] || [];
      
      const apiData = {
        message: messageContent,
        agenteId: parseInt(activeAgentId),
        conversationHistory: conversationHistory.slice(-10)
      };

      console.log('📤 API Request data:', apiData);

      const response = await chatService.sendChatMessage(apiData);
      
      console.log('📥 API Response:', response);

      // ✅ Add a small delay to make the typing feel more natural
      await new Promise(resolve => setTimeout(resolve, 500));

      // Add AI response
      const botMessage = {
        id: Date.now() + 1,
        type: 'bot',
        content: response.response,
        timestamp: new Date(),
      };

      setChatMessages(prev => ({
        ...prev,
        [activeAgentId]: [...(prev[activeAgentId] || []), botMessage]
      }));

    } catch (error) {
      console.error('❌ Error details:', error.response?.data || error.message);
      
      let errorMessage = 'Lo siento, ocurrió un error al procesar tu mensaje.';
      
      if (error.response?.status === 429) {
        errorMessage = 'Se ha excedido el límite de uso. Por favor, espera un momento antes de intentar nuevamente.';
      } else if (error.response?.status === 500) {
        errorMessage = 'Error del servidor. Por favor, verifica que la API key de Gemini esté configurada correctamente.';
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      }

      // Add error message
      const errorBotMessage = {
        id: Date.now() + 1,
        type: 'bot',
        content: `⚠️ ${errorMessage}`,
        timestamp: new Date(),
        isError: true
      };

      setChatMessages(prev => ({
        ...prev,
        [activeAgentId]: [...(prev[activeAgentId] || []), errorBotMessage]
      }));

      setError(errorMessage);
    } finally {
      setIsTyping(false); // ✅ Hide typing indicator
      setIsSendingMessage(false); // ✅ Reset sending state
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('es-ES', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatLastMessageTime = (date) => {
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Ahora';
    if (minutes < 60) return `${minutes}m`;
    if (hours < 24) return `${hours}h`;
    if (days < 7) return `${days}d`;
    return date.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' });
  };

  const activeAgent = agentesDisponibles.find(agent => agent.id === activeAgentId);
  const messages = chatMessages[activeAgentId] || [];

  // ✅ Only show loading spinner for initial load
  if (isInitialLoading) return <LoadingSpinner message="Cargando agentes disponibles..." />;

  if (agentesDisponibles.length === 0) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <h3 className="text-xl font-semibold text-gray-600 mb-2">
            No tienes agentes asignados
          </h3>
          <p className="text-gray-500">
            Contacta a un administrador para que te asigne agentes IA.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full bg-white rounded-lg shadow-lg overflow-hidden" style={{ height: 'calc(100vh - 140px)' }}>
      
      {/* Sidebar - Agentes Disponibles */}
      <div className="w-80 bg-gray-50 border-r border-gray-200 flex flex-col">
        
        {/* Header del sidebar */}
        <div className="p-4 bg-white border-b border-gray-200">
          <h3 className="font-semibold text-gray-800 flex items-center">
            <span className="mr-2">🤖</span>
            Agentes Disponibles
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            {agentesDisponibles.length} agente(s) asignado(s)
          </p>
        </div>

        {/* Lista de agentes */}
        <div className="flex-1 overflow-y-auto">
          {agentesDisponibles.map((agent) => {
            const lastMessage = messages.length > 0 ? messages[messages.length - 1] : null;
            const hasUnread = false; // TODO: Implementar lógica de no leídos
            
            return (
              <div
                key={agent.id}
                onClick={() => switchAgent(agent.id)}
                className={`p-4 border-b border-gray-100 cursor-pointer transition-colors hover:bg-blue-50 ${
                  activeAgentId === agent.id ? 'bg-blue-100 border-l-4 border-l-psico-azul-principal' : ''
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-full bg-psico-azul-principal flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                    {agent.avatar}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-gray-900 truncate">
                        {agent.nombre}
                      </h4>
                      <span className="text-xs text-gray-500">
                        {lastMessage ? formatLastMessageTime(lastMessage.timestamp) : ''}
                      </span>
                    </div>
                    
                    <div className="flex items-center justify-between mt-1">
                      <p className="text-sm text-gray-600 truncate">
                        {lastMessage ? lastMessage.content.substring(0, 30) + '...' : agent.descripcion}
                      </p>
                      {hasUnread && (
                        <span className="bg-psico-azul-principal text-white text-xs rounded-full px-2 py-1 min-w-[20px] text-center">
                          1
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer del sidebar */}
        <div className="p-4 bg-white border-t border-gray-200">
          <div className="text-xs text-gray-500 text-center">
            <p><strong>Usuario:</strong> {user?.nombre}</p>
            <p><strong>Tipo:</strong> {user?.tipo_usuario?.nombre}</p>
          </div>
        </div>
      </div>

      {/* Área principal del chat */}
      <div className="flex-1 flex flex-col">
        
        {/* Header del chat activo */}
        {activeAgent && (
          <div className="p-4 bg-white border-b border-gray-200 flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-full bg-psico-azul-principal flex items-center justify-center text-white font-bold">
                {activeAgent.avatar}
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">
                  {activeAgent.nombre}
                </h3>
                <p className="text-sm text-psico-verde-apoyo">
                  {/* ✅ Show typing status in header */}
                  {isTyping ? '✍️ Escribiendo...' : '● En línea'} - {activeAgent.descripcion}
                </p>
              </div>
            </div>
            
            <div className="text-sm text-gray-500">
              Agente especializado
            </div>
          </div>
        )}

        {/* Área de mensajes */}
        <div 
          ref={chatContainerRef}
          className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 chat-messages"
          style={{ 
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23f8fafc' fill-opacity='0.4'%3E%3Ccircle cx='30' cy='30' r='1'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            minHeight: '200px'
          }}
        >
          {/* Mensaje de bienvenida */}
          {messages.length === 0 && activeAgent && !isTyping && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-200 px-4 py-3 rounded-lg rounded-bl-sm shadow-sm max-w-md">
                <p className="text-sm">
                  ¡Hola! Soy <strong>{activeAgent.nombre}</strong>. {activeAgent.descripcion}
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  ¿En qué puedo ayudarte hoy?
                </p>
              </div>
            </div>
          )}

          {/* Mensajes del chat */}
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-3 rounded-lg shadow-sm ${
                  message.type === 'user'
                    ? 'bg-psico-azul-principal text-white rounded-br-sm'
                    : message.isError
                    ? 'bg-red-100 text-red-800 border border-red-200 rounded-bl-sm'
                    : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                <p className={`text-xs mt-1 ${
                  message.type === 'user' ? 'text-blue-100' : 'text-gray-500'
                }`}>
                  {formatTime(message.timestamp)}
                </p>
              </div>
            </div>
          ))}

          {/* ✅ Enhanced Typing Indicator - Realistic bubble */}
          {isTyping && (
            <div className="flex justify-start">
              <div className="bg-white border border-gray-200 px-4 py-3 rounded-lg rounded-bl-sm shadow-sm max-w-xs">
                <div className="flex items-center space-x-2">
                  <div className="flex space-x-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                  </div>
                  <span className="text-xs text-gray-500 ml-2">
                    {activeAgent?.nombre} está escribiendo
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Referencia para scroll automático */}
          <div ref={messagesEndRef} />
        </div>

        {/* Área de input */}
        <div className="p-4 bg-white border-t border-gray-200">
          {error && <ErrorMessage className="mb-3">{error}</ErrorMessage>}
          
          <div className="flex space-x-3 items-end">
            <div className="flex-1">
              <textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Escribe tu mensaje aquí..."
                className="w-full resize-none border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-psico-azul-principal focus:border-transparent"
                rows="1"
                disabled={isSendingMessage || !activeAgent} // ✅ Disable during sending
                style={{ minHeight: '44px', maxHeight: '120px' }}
                onInput={(e) => {
                  e.target.style.height = 'auto';
                  e.target.style.height = e.target.scrollHeight + 'px';
                }}
              />
            </div>
            <button
              onClick={handleSendMessage}
              disabled={!inputMessage.trim() || isSendingMessage || !activeAgent} // ✅ Disable during sending
              className="bg-psico-azul-principal hover:bg-psico-azul-oscuro disabled:opacity-50 disabled:cursor-not-allowed text-white p-3 rounded-lg transition-colors"
            >
              {/* ✅ Show different icon when sending */}
              {isSendingMessage ? (
                <div className="w-5 h-5 animate-spin rounded-full border-2 border-white border-t-transparent"></div>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              )}
            </button>
          </div>
          
          <div className="mt-2 text-center">
            <p className="text-xs text-gray-500">
              🔒 Conversación privada y segura • Para emergencias consulta a un profesional
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;