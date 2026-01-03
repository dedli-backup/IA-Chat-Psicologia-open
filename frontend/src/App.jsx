import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { 
  Login, 
  Dashboard, 
  Chat,
  AgentesIA,
  TokenUsageDashboard,
  AdminTokenManagement,
  TokenManagement,
  ProtectedRoute, 
  AdminRoute,
  UsersList,
  CreateUser,
  EditUser,
  UserChatsView,
  BulkUserUpload,
  DependenciasList,
  CreateDependencia,
  EditDependencia
} from './components';
import PasswordResetManagement from './components/PasswordResetManagement';
import ResetPassword from './components/ResetPassword';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            {/* Ruta pública */}
            <Route path="/login" element={<Login />} />
            
            {/* Ruta pública para reseteo de contraseña */}
            <Route path="/reset-password" element={<ResetPassword />} />
            
            {/* Rutas protegidas */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
            
            <Route path="/chat" element={
              <ProtectedRoute>
                <Chat />
              </ProtectedRoute>
            } />
            
            {/* Rutas de administrador */}
            <Route path="/users" element={
              <AdminRoute>
                <UsersList />
              </AdminRoute>
            } />
            
            <Route path="/users/create" element={
              <AdminRoute>
                <CreateUser />
              </AdminRoute>
            } />
            
            <Route path="/bulk-user-upload" element={
              <AdminRoute>
                <BulkUserUpload />
              </AdminRoute>
            } />
            
            <Route path="/users/edit/:id" element={
              <AdminRoute>
                <EditUser />
              </AdminRoute>
            } />
            
            <Route path="/users/:userId/chats" element={
              <AdminRoute>
                <UserChatsView />
              </AdminRoute>
            } />
            
            <Route path="/dependencias" element={
              <AdminRoute>
                <DependenciasList />
              </AdminRoute>
            } />
            
            <Route path="/dependencias/create" element={
              <AdminRoute>
                <CreateDependencia />
              </AdminRoute>
            } />

            <Route path="/dependencias/edit/:id" element={
              <AdminRoute>
                <EditDependencia />
              </AdminRoute>
            } />

            {/* Rutas de gestión de agentes IA */}
            <Route path="/agentes" element={
              <AdminRoute>
                <AgentesIA />
              </AdminRoute>
            } />
            
            {/* Token management route - unified */}
            <Route path="/tokens" element={
              <ProtectedRoute>
                <TokenManagement />
              </ProtectedRoute>
            } />

            {/* Rutas de administrador adicionales */}
            <Route path="/admin/user-chats" element={
              <AdminRoute>
                <UserChatsView />
              </AdminRoute>
            } />

            <Route path="/admin/password-reset" element={
              <AdminRoute>
                <PasswordResetManagement />
              </AdminRoute>
            } />

            <Route path="/password-reset" element={
              <AdminRoute>
                <PasswordResetManagement />
              </AdminRoute>
            } />
            
            {/* Redirecciones */}
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
