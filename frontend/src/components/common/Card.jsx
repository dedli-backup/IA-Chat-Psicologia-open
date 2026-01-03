const Card = ({ 
  children, 
  title, 
  subtitle,
  icon,
  variant = "default",
  className = "",
  headerClassName = "",
  onClick,
  ...props
}) => {
  const cardClasses = {
    default: "card",
    psico: "card-psico",
    gradient: "card gradient-psico-suave"
  };

  const handleClick = onClick ? { onClick } : {};

  return (
    <div 
      className={`${cardClasses[variant]} ${className}`}
      {...handleClick}
      {...props}
    >
      {(title || subtitle || icon) && (
        <div className={`mb-4 ${headerClassName}`}>
          <div className="flex items-center space-x-3">
            {icon && (
              <div className="w-10 h-10 bg-psico-azul-principal rounded-full flex items-center justify-center">
                <span className="text-white font-bold">{icon}</span>
              </div>
            )}
            <div>
              {title && (
                <h3 className="text-lg font-medium text-psico-gris-oscuro">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-sm text-psico-gris-medio mt-1">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
      {children}
    </div>
  );
};

export default Card;