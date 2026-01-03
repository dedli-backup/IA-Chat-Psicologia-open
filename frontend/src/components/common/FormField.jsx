const FormField = ({
  label,
  name,
  type = "text",
  value,
  onChange,
  error,
  placeholder,
  required = false,
  disabled = false,
  options = [],
  rows = 3,
  maxLength,
  helpText,
  className = ""
}) => {
  const inputClasses = `input-field ${error ? 'border-red-500' : ''} ${className}`;

  const renderInput = () => {
    switch (type) {
      case 'select':
        return (
          <select
            name={name}
            value={value}
            onChange={onChange}
            className={inputClasses}
            disabled={disabled}
          >
            {options.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );
      
      case 'textarea':
        return (
          <textarea
            name={name}
            value={value}
            onChange={onChange}
            rows={rows}
            className={inputClasses}
            placeholder={placeholder}
            disabled={disabled}
            maxLength={maxLength}
          />
        );
      
      case 'checkbox':
        return (
          <div className="flex items-center">
            <input
              type="checkbox"
              name={name}
              checked={value}
              onChange={onChange}
              className="h-4 w-4 text-psico-azul-principal focus:ring-psico-azul-principal border-gray-300 rounded"
              disabled={disabled}
            />
            <label className="ml-2 block text-sm text-gray-900">
              {label}
            </label>
          </div>
        );
      
      default:
        return (
          <input
            type={type}
            name={name}
            value={value}
            onChange={onChange}
            className={inputClasses}
            placeholder={placeholder}
            disabled={disabled}
            maxLength={maxLength}
          />
        );
    }
  };

  if (type === 'checkbox') {
    return (
      <div>
        {renderInput()}
        {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
        {helpText && <p className="text-xs text-gray-500 mt-1">{helpText}</p>}
      </div>
    );
  }

  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {renderInput()}
      {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
      {helpText && <p className="text-xs text-gray-500 mt-1">{helpText}</p>}
      {maxLength && type !== 'checkbox' && (
        <p className="text-xs text-gray-400 mt-1">
          {value?.length || 0}/{maxLength} caracteres
        </p>
      )}
    </div>
  );
};

export default FormField;