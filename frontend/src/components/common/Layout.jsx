import Header from '../layout/Header';

const Layout = ({ 
  children, 
  headerProps = {},
  maxWidth = "7xl",
  padding = "6" 
}) => {
  const maxWidthClasses = {
    "4xl": "max-w-4xl",
    "6xl": "max-w-6xl", 
    "7xl": "max-w-7xl"
  };

  return (
    <div className="min-h-screen bg-psico-gris-claro">
      <Header {...headerProps} />
      
      <main className={`${maxWidthClasses[maxWidth]} mx-auto py-${padding} sm:px-6 lg:px-8`}>
        <div className="px-4 py-6 sm:px-0">
          {children}
        </div>
      </main>
    </div>
  );
};

export default Layout;