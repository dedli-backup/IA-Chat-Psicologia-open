/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Colores Facultad de Psicología
        'psico-azul-principal': '#233993',      // Color principal de la facultad
        'psico-azul-oscuro': '#1A2B70',        // Versión más oscura para hover
        'psico-azul-claro': '#4A5FB8',         // Versión más clara
        'psico-azul-suave': '#E8EBFF',         // Azul muy claro para fondos
        
        // Colores complementarios
        'psico-gris-oscuro': '#2D3748',        // Para textos
        'psico-gris-medio': '#4A5568',         // Para subtextos
        'psico-gris-claro': '#F7FAFC',         // Para fondos
        
        // Colores de apoyo psicológico
        'psico-verde-apoyo': '#38A169',        // Verde para estados positivos
        'psico-naranja-atencion': '#ED8936',   // Naranja para alertas
        'psico-morado-especialidad': '#805AD5', // Morado para elementos especiales
      }
    },
  },
  plugins: [],
}