import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const usePageInfo = () => {
  const location = useLocation();
  const [pageInfo, setPageInfo] = useState({
    notifications: 0,
    badge: null,
    quickAction: null
  });

  useEffect(() => {
    const updatePageInfo = () => {
      const path = location.pathname;
      const info = { notifications: 0, badge: null, quickAction: null };

      switch (path) {
        case '/chat':
          info.badge = { text: 'Activo', color: 'green' };
          info.quickAction = { icon: '➕', text: 'Nueva Conversación', action: 'new-chat' };
          break;
        
        case '/users':
          info.badge = { text: 'Admin', color: 'purple' };
          info.quickAction = { icon: '👤', text: 'Nuevo Usuario', action: 'new-user' };
          break;
        
        case '/tokens':
          info.badge = { text: 'Gestión', color: 'yellow' };
          info.quickAction = { icon: '🔄', text: 'Actualizar', action: 'refresh' };
          break;
        
        case '/agentes':
          info.badge = { text: 'IA', color: 'blue' };
          info.quickAction = { icon: '🤖', text: 'Nuevo Agente', action: 'new-agent' };
          break;
        
        case '/dependencias':
          info.badge = { text: 'Org', color: 'indigo' };
          info.quickAction = { icon: '🏢', text: 'Nueva Dependencia', action: 'new-dep' };
          break;
        
        default:
          info.badge = { text: 'Home', color: 'gray' };
          break;
      }

      setPageInfo(info);
    };

    updatePageInfo();
  }, [location.pathname]);

  return pageInfo;
};

export default usePageInfo;
