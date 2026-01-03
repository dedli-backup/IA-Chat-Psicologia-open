// Common Components
export { default as Button } from './common/Button';
export { default as Card } from './common/Card';
export { default as LoadingSpinner } from './common/LoadingSpinner';
export { default as ErrorMessage } from './common/ErrorMessage';
export { default as FormField } from './common/FormField';

// Layout Components  
export { default as Header } from './layout/Header';
export { default as PageLayout } from './layout/PageLayout';

// Page Components - CORREGIDO: están en la raíz de components, no en pages/
export { default as Dashboard } from './Dashboard';
export { default as AgentesIA } from './AgentesIA';
export { default as Chat } from './Chat';
export { default as TokenUsageDashboard } from './TokenUsageDashboard';
export { default as AdminTokenManagement } from './AdminTokenManagement';
export { default as TokenManagement } from './TokenManagement';

// Chat Components
export { default as ChatInterface } from './chat/ChatInterface';

// Auth Components
export { default as Login } from './Login';
export { default as ProtectedRoute } from './ProtectedRoute';
export { default as AdminRoute } from './AdminRoute';
export { default as ResetPassword } from './ResetPassword';

// User Management
export { default as UsersList } from './UsersList';
export { default as CreateUser } from './CreateUser';
export { default as EditUser } from './EditUser';
export { default as UserChatsView } from './UserChatsView';
export { default as BulkUserUpload } from './BulkUserUpload';

// Dependencias Management
export { default as DependenciasList } from './DependenciasList';
export { default as CreateDependencia } from './CreateDependencia';
export { default as EditDependencia } from './EditDependencia';