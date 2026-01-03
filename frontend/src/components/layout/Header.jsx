import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import usePageInfo from '../../hooks/usePageInfo';

const Header = ({ 
  title, 
  subtitle, 
  backTo, 
  backLabel = "Volver", 
  variant = "primary",
  showUserInfo = true,
  children 
}) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const pageInfo = usePageInfo();
  const [openDropdown, setOpenDropdown] = useState(null);
  const [showMobileUserMenu, setShowMobileUserMenu] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  // Keyboard shortcut for dashboard
  useEffect(() => {
    const handleKeyPress = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'h') {
        event.preventDefault();
        navigate('/dashboard');
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [navigate]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.dropdown-container') && 
          !event.target.closest('.mobile-user-menu') &&
          !event.target.closest('.mobile-menu-container')) {
        setOpenDropdown(null);
        setShowMobileUserMenu(false);
        setShowMobileMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleDropdown = (itemPath) => {
    setOpenDropdown(openDropdown === itemPath ? null : itemPath);
  };

  const headerClasses = {
    primary: "header-psico-principal",
    secondary: "header-psico-secundario"
  };

  // Navigation items based on user type
  const getNavigationItems = () => {
    const items = [
      { path: '/dashboard', label: '🏠 Dashboard', icon: '🏠' },
      { path: '/chat', label: '💬 Chat', icon: '💬' },
    ];

    if (user?.tipo_usuario?.nombre === 'admin') {
      items.push(
        { 
          path: '/users', 
          label: '👥 Usuarios', 
          icon: '👥',
          hasDropdown: true,
          dropdownItems: [
            { path: '/users', label: 'Ver Usuarios', icon: '👁️' },
            { path: '/users/create', label: 'Crear Usuario', icon: '➕' }
          ]
        },
        { 
          path: '/dependencias', 
          label: '🏢 Dependencias', 
          icon: '🏢',
          hasDropdown: true,
          dropdownItems: [
            { path: '/dependencias', label: 'Ver Dependencias', icon: '👁️' },
            { path: '/dependencias/create', label: 'Crear Dependencia', icon: '➕' }
          ]
        },
        { path: '/agentes', label: '🤖 Agentes IA', icon: '🤖' },
        { path: '/tokens', label: '🪙 Tokens', icon: '🪙' },
      );
    }

    return items;
  };

  const navigationItems = getNavigationItems();
  const currentPath = location.pathname;

  return (
    <>
      <header className={headerClasses[variant]}>
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-3 sm:py-4">
            
            {/* Left Section */}
            <div className="flex items-center space-x-2 sm:space-x-4 flex-1 min-w-0">
              <div className="flex items-center space-x-2 sm:space-x-3 flex-1 min-w-0">
                <div className="hidden sm:block">
                  {children}
                </div>
                <div className="min-w-0 flex-1">
                  <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-white truncate">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="text-blue-100 text-xs sm:text-sm truncate">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Right Section */}
            <div className="flex items-center space-x-2 sm:space-x-4 flex-shrink-0">
              {showUserInfo && user && (
                <div className="text-right hidden md:block">
                  <p className="text-white font-medium text-sm truncate max-w-32 lg:max-w-none">
                    {user.nombre}
                  </p>
                  <p className="text-blue-100 text-xs capitalize">
                    {user.tipo_usuario?.nombre}
                    {user.dependencia && (
                      <span className="text-xs block truncate max-w-32">
                        {user.dependencia.nombre}
                      </span>
                    )}
                  </p>
                </div>
              )}
              
              {showUserInfo && (
                <button
                  onClick={logout}
                  className="hidden md:inline-flex bg-white bg-opacity-20 hover:bg-opacity-30 text-white font-medium py-2 px-4 rounded-md transition-all duration-200 text-sm"
                  title={`Cerrar sesión - ${user?.nombre || ''}`}
                >
                  Cerrar Sesión
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Bar */}
      <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14">
            
            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center space-x-1 flex-1">
              {navigationItems.map((item) => (
                <div key={item.path} className="dropdown-container relative">
                  {item.hasDropdown ? (
                    <>
                      <button
                        onClick={() => toggleDropdown(item.path)}
                        title={`Ir a ${item.label}`}
                        className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                          currentPath.startsWith(item.path)
                            ? 'bg-blue-100 text-blue-700 shadow-sm ring-1 ring-blue-200'
                            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                        }`}
                      >
                        <span className="text-base">{item.icon}</span>
                        <span>{item.label.replace(/^[^\s]+\s/, '')}</span>
                        <span className={`ml-1 transition-transform duration-200 text-xs ${
                          openDropdown === item.path ? 'rotate-180' : ''
                        }`}>▼</span>
                      </button>
                      
                      {/* Desktop Dropdown Menu */}
                      {openDropdown === item.path && (
                        <div 
                          className="absolute top-full left-0 mt-1 w-48 bg-white rounded-md shadow-xl ring-1 ring-black ring-opacity-5 z-50 border border-gray-200"
                        >
                          <div className="py-1">
                            {item.dropdownItems && item.dropdownItems.length > 0 ? (
                              item.dropdownItems.map((dropdownItem) => (
                                <button
                                  key={dropdownItem.path}
                                  onClick={() => {
                                    navigate(dropdownItem.path);
                                    setOpenDropdown(null);
                                  }}
                                  className={`w-full text-left px-4 py-2 text-sm transition-colors duration-200 flex items-center space-x-2 hover:bg-gray-50 ${
                                    currentPath === dropdownItem.path
                                      ? 'bg-blue-50 text-blue-700'
                                      : 'text-gray-700 hover:bg-gray-100'
                                  }`}
                                >
                                  <span className="text-base">{dropdownItem.icon}</span>
                                  <span>{dropdownItem.label}</span>
                                </button>
                              ))
                            ) : (
                              <div className="px-4 py-2 text-sm text-gray-500">No hay opciones disponibles</div>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <button
                      onClick={() => navigate(item.path)}
                      title={`Ir a ${item.label}`}
                      className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                        currentPath === item.path
                          ? 'bg-blue-100 text-blue-700 shadow-sm ring-1 ring-blue-200'
                          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                      }`}
                    >
                      <span className="text-base">{item.icon}</span>
                      <span>{item.label.replace(/^[^\s]+\s/, '')}</span>
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Mobile Hamburger Menu */}
            <div className="md:hidden mobile-menu-container relative">
              <button
                onClick={() => setShowMobileMenu(!showMobileMenu)}
                className="flex items-center justify-center w-10 h-10 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100 transition-colors"
                aria-label="Abrir menú de navegación"
              >
                <div className="flex flex-col space-y-1">
                  <span className={`block h-0.5 w-6 bg-current transition-all duration-200 ${
                    showMobileMenu ? 'rotate-45 translate-y-1.5' : ''
                  }`}></span>
                  <span className={`block h-0.5 w-6 bg-current transition-all duration-200 ${
                    showMobileMenu ? 'opacity-0' : ''
                  }`}></span>
                  <span className={`block h-0.5 w-6 bg-current transition-all duration-200 ${
                    showMobileMenu ? '-rotate-45 -translate-y-1.5' : ''
                  }`}></span>
                </div>
              </button>

              {/* Mobile Menu Dropdown */}
              {showMobileMenu && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-lg shadow-xl ring-1 ring-black ring-opacity-5 z-50 border border-gray-200">
                  <div className="py-2">
                    <div className="px-4 py-2 border-b border-gray-100">
                      <h3 className="text-sm font-semibold text-gray-900">Navegación</h3>
                    </div>
                    {navigationItems.map((item) => (
                      <div key={item.path}>
                        {item.hasDropdown ? (
                          <div>
                            <div className="px-4 py-1">
                              <span className="text-xs font-medium text-gray-500 uppercase tracking-wider">
                                {item.label.replace(/^[^\s]+\s/, '')}
                              </span>
                            </div>
                            {item.dropdownItems?.map((dropdownItem) => (
                              <button
                                key={dropdownItem.path}
                                onClick={() => {
                                  navigate(dropdownItem.path);
                                  setShowMobileMenu(false);
                                }}
                                className={`w-full text-left px-6 py-2 text-sm transition-colors duration-200 flex items-center space-x-3 ${
                                  currentPath === dropdownItem.path
                                    ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                                    : 'text-gray-700 hover:bg-gray-50'
                                }`}
                              >
                                <span className="text-base">{dropdownItem.icon}</span>
                                <span>{dropdownItem.label}</span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              navigate(item.path);
                              setShowMobileMenu(false);
                            }}
                            className={`w-full text-left px-4 py-3 text-sm transition-colors duration-200 flex items-center space-x-3 ${
                              currentPath === item.path
                                ? 'bg-blue-50 text-blue-700 border-r-2 border-blue-700'
                                : 'text-gray-700 hover:bg-gray-50'
                            }`}
                          >
                            <span className="text-base">{item.icon}</span>
                            <span>{item.label.replace(/^[^\s]+\s/, '')}</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Side Actions - Mobile User Info */}
            <div className="flex items-center space-x-2 md:hidden">
              {showUserInfo && user && (
                <div className="mobile-user-menu relative">
                  <button
                    onClick={() => setShowMobileUserMenu(!showMobileUserMenu)}
                    className="flex items-center space-x-1 p-1 rounded-md hover:bg-gray-100 transition-colors"
                  >
                    <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs font-bold">
                        {user.nombre?.charAt(0)?.toUpperCase()}
                      </span>
                    </div>
                    <span className="text-xs text-gray-600 truncate max-w-16">
                      {user.tipo_usuario?.nombre}
                    </span>
                    <span className={`text-xs transition-transform duration-200 ${
                      showMobileUserMenu ? 'rotate-180' : ''
                    }`}>▼</span>
                  </button>
                  
                  {/* Mobile User Dropdown */}
                  {showMobileUserMenu && (
                    <div className="absolute top-full right-0 mt-1 w-56 bg-white rounded-md shadow-xl ring-1 ring-black ring-opacity-5 z-50 border border-gray-200">
                      <div className="py-2">
                        <div className="px-4 py-2 border-b border-gray-100">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {user.nombre}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {user.email}
                          </p>
                          <p className="text-xs text-blue-600 capitalize">
                            {user.tipo_usuario?.nombre}
                          </p>
                          {user.dependencia && (
                            <p className="text-xs text-gray-500 truncate">
                              {user.dependencia.nombre}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => {
                            logout();
                            setShowMobileUserMenu(false);
                          }}
                          className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                        >
                          Cerrar Sesión
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>
    </>
  );
};

export default Header;