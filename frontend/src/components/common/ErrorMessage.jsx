const ErrorMessage = ({ message, onRetry, className = "" }) => {
  return (
    <div className={`bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <span className="mr-2">⚠️</span>
          <span>{message}</span>
        </div>
        {onRetry && (
          <button 
            onClick={onRetry}
            className="text-red-600 hover:text-red-800 underline font-medium"
          >
            Reintentar
          </button>
        )}
      </div>
    </div>
  );
};

export default ErrorMessage;