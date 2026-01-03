import React, { useState, useEffect } from 'react';
import Papa from 'papaparse';
import { userService } from '../services/api';
import Card from './common/Card';
import Button from './common/Button';
import ErrorMessage from './common/ErrorMessage';
import LoadingSpinner from './common/LoadingSpinner';
import PageLayout from './layout/PageLayout';

const BulkUserUpload = () => {
    const [file, setFile] = useState(null);
    const [preview, setPreview] = useState([]);
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState(null);
    const [error, setError] = useState('');
    const [isDragOver, setIsDragOver] = useState(false);
    const [dragCounter, setDragCounter] = useState(0);

    // Prevenir el comportamiento por defecto de drag and drop en toda la ventana
    useEffect(() => {
        const handleWindowDragOver = (e) => {
            e.preventDefault();
        };

        const handleWindowDrop = (e) => {
            e.preventDefault();
        };

        // Agregar event listeners a la ventana para prevenir comportamiento por defecto
        document.addEventListener('dragover', handleWindowDragOver);
        document.addEventListener('drop', handleWindowDrop);

        // Limpiar event listeners al desmontar
        return () => {
            document.removeEventListener('dragover', handleWindowDragOver);
            document.removeEventListener('drop', handleWindowDrop);
        };
    }, []);

    const handleFileChange = (event) => {
        const selectedFile = event.target.files[0];
        processFile(selectedFile);
    };

    const processFile = (selectedFile) => {
        setFile(selectedFile);
        setResults(null);
        setError('');

        if (selectedFile) {
            // Verificar la extensión del archivo en lugar del tipo MIME
            const fileName = selectedFile.name.toLowerCase();
            const isCSV = fileName.endsWith('.csv') || selectedFile.type === 'text/csv' || selectedFile.type === 'application/vnd.ms-excel';
            
            if (isCSV) {
                // Procesar archivo CSV para vista previa
                Papa.parse(selectedFile, {
                    header: true,
                    skipEmptyLines: true,
                    complete: (result) => {
                        if (result.errors.length > 0) {
                            setError('Error al procesar el archivo CSV: ' + result.errors[0].message);
                            return;
                        }
                        setPreview(result.data.slice(0, 5)); // Mostrar solo las primeras 5 filas
                    },
                    error: (error) => {
                        setError('Error al leer el archivo: ' + error.message);
                    }
                });
            } else {
                setError('Por favor, selecciona un archivo CSV válido (debe tener extensión .csv)');
                setFile(null);
                setPreview([]);
            }
        }
    };

    // Funciones para drag and drop mejoradas
    const handleDragEnter = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragCounter(prev => prev + 1);
        if (!isDragOver) {
            setIsDragOver(true);
        }
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setDragCounter(prev => {
            const newCount = prev - 1;
            if (newCount <= 0) {
                setIsDragOver(false);
                return 0;
            }
            return newCount;
        });
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        // Mantener el estado activo
        if (!isDragOver) {
            setIsDragOver(true);
        }
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        // Reset estados
        setIsDragOver(false);
        setDragCounter(0);

        const droppedFiles = Array.from(e.dataTransfer.files);
        
        if (droppedFiles.length > 0) {
            const droppedFile = droppedFiles[0];
            processFile(droppedFile);
        }
    };

    const handleUpload = async () => {
        if (!file) {
            setError('Por favor, selecciona un archivo CSV');
            return;
        }

        setLoading(true);
        setError('');

        try {
            // Procesar todo el archivo CSV
            Papa.parse(file, {
                header: true,
                skipEmptyLines: true,
                complete: async (result) => {
                    if (result.errors.length > 0) {
                        setError('Error al procesar el archivo CSV: ' + result.errors[0].message);
                        setLoading(false);
                        return;
                    }

                    try {
                        const response = await userService.bulkUpload(result.data);

                        setResults(response.resultados);
                    } catch (apiError) {
                        console.error('Error en la carga masiva:', apiError);
                        setError(apiError.response?.data?.error || 'Error al procesar los usuarios');
                    } finally {
                        setLoading(false);
                    }
                },
                error: (error) => {
                    setError('Error al leer el archivo: ' + error.message);
                    setLoading(false);
                }
            });
        } catch (error) {
            console.error('Error:', error);
            setError('Error inesperado al procesar el archivo');
            setLoading(false);
        }
    };

    const downloadTemplate = () => {
        const csvContent = `nombre,email,password,tipo_usuario,dependencia,semestre,grupo
Juan Pérez,juan.perez@email.com,password123,estudiante,Facultad de Psicología,1,A
María García,maria.garcia@email.com,password456,docente,Facultad de Psicología,,
Carlos López,carlos.lopez@email.com,password789,estudiante,Facultad de Psicología,3,B`;

        // Agregar BOM para UTF-8
        const BOM = '\uFEFF';
        const csvWithBOM = BOM + csvContent;
        
        const blob = new Blob([csvWithBOM], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.setAttribute('href', url);
        link.setAttribute('download', 'plantilla_usuarios.csv');
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const headerProps = {
        title: "Carga Masiva de Usuarios",
        backTo: "/users",
        backLabel: "Volver a Usuarios",
        showUserInfo: true
    };

    return (
        <PageLayout headerProps={headerProps} maxWidth="6xl">
            <div className="space-y-6">
                {/* Instrucciones y descarga de plantilla */}
                <Card 
                    variant="psico"
                    title="📋 Instrucciones de Uso"
                    subtitle="Sigue estos pasos para una carga exitosa"
                >
                    <div className="space-y-6">
                        <div className="bg-psico-azul-suave rounded-lg p-4">
                            <h4 className="font-semibold text-psico-azul-principal mb-3 flex items-center">
                                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Requisitos del archivo CSV
                            </h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-psico-gris-oscuro">
                                <div className="space-y-2">
                                    <div className="flex items-start">
                                        <span className="w-2 h-2 bg-psico-azul-principal rounded-full mt-2 mr-3 flex-shrink-0"></span>
                                        <span>Formato CSV con extensión .csv</span>
                                    </div>
                                    <div className="flex items-start">
                                        <span className="w-2 h-2 bg-psico-azul-principal rounded-full mt-2 mr-3 flex-shrink-0"></span>
                                        <span>Separador: comas (,)</span>
                                    </div>
                                    <div className="flex items-start">
                                        <span className="w-2 h-2 bg-psico-azul-principal rounded-full mt-2 mr-3 flex-shrink-0"></span>
                                        <span>Primera fila con nombres de columnas</span>
                                    </div>
                                    <div className="flex items-start">
                                        <span className="w-2 h-2 bg-psico-azul-principal rounded-full mt-2 mr-3 flex-shrink-0"></span>
                                        <span>Máximo 1000 usuarios por archivo</span>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <div className="flex items-start">
                                        <span className="w-2 h-2 bg-psico-verde-apoyo rounded-full mt-2 mr-3 flex-shrink-0"></span>
                                        <span><strong>Requeridas:</strong> nombre, email, password, tipo_usuario</span>
                                    </div>
                                    <div className="flex items-start">
                                        <span className="w-2 h-2 bg-psico-naranja-atencion rounded-full mt-2 mr-3 flex-shrink-0"></span>
                                        <span><strong>Opcionales:</strong> dependencia, semestre, grupo</span>
                                    </div>
                                    <div className="flex items-start">
                                        <span className="w-2 h-2 bg-psico-morado-especialidad rounded-full mt-2 mr-3 flex-shrink-0"></span>
                                        <span>Para estudiantes: semestre y grupo son obligatorios</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-center">
                            <Button
                                onClick={downloadTemplate}
                                variant="especial"
                                size="lg"
                                icon={
                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                }
                            >
                                Descargar Plantilla CSV
                            </Button>
                        </div>
                    </div>
                </Card>

                {/* Sección de carga de archivo */}
                <Card 
                    variant="psico"
                    title="📁 Seleccionar Archivo"
                    subtitle={isDragOver ? "¡Archivo detectado! Suéltalo para procesarlo" : "Arrastra tu archivo CSV aquí o haz clic para seleccionar"}
                >
                    <div className="space-y-4">
                        {/* Área de drag and drop */}
                        <div 
                            className={`border-2 border-dashed rounded-lg p-8 text-center transition-all duration-300 bg-gradient-to-br from-psico-azul-suave to-white ${
                                isDragOver 
                                    ? 'border-psico-azul-principal bg-psico-azul-suave border-solid transform scale-105 shadow-xl ring-4 ring-psico-azul-principal ring-opacity-25' 
                                    : 'border-psico-azul-claro hover:border-psico-azul-principal hover:shadow-md'
                            }`}
                            onDragEnter={handleDragEnter}
                            onDragLeave={handleDragLeave}
                            onDragOver={handleDragOver}
                            onDrop={handleDrop}
                        >
                            <div className="flex flex-col items-center space-y-4">
                                <div className={`w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 ${
                                    isDragOver 
                                        ? 'bg-psico-azul-principal animate-bounce scale-110 shadow-lg' 
                                        : 'bg-psico-azul-principal shadow-md'
                                }`}>
                                    {isDragOver ? (
                                        <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                    ) : (
                                        <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                                        </svg>
                                    )}
                                </div>
                                <div>
                                    {isDragOver ? (
                                        <div className="text-center">
                                            <p className="text-xl font-bold text-psico-azul-principal mb-2 animate-pulse">
                                                ¡Suelta el archivo aquí!
                                            </p>
                                            <p className="text-sm text-psico-gris-medio">
                                                Procesaremos tu archivo CSV automáticamente
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="text-center">
                                            <label className="cursor-pointer">
                                                <span className="text-xl font-semibold text-psico-azul-principal hover:text-psico-azul-oscuro transition-colors duration-200">
                                                    Arrastra tu archivo CSV aquí
                                                </span>
                                                <br />
                                                <span className="text-lg text-psico-gris-medio">
                                                    o haz clic para seleccionar
                                                </span>
                                                <input
                                                    type="file"
                                                    accept=".csv,text/csv,application/vnd.ms-excel"
                                                    onChange={handleFileChange}
                                                    className="hidden"
                                                />
                                            </label>
                                            <p className="text-sm text-psico-gris-medio mt-3">
                                                Solo archivos CSV (*.csv) • Máximo 1000 usuarios
                                            </p>
                                        </div>
                                    )}
                                </div>
                                {file && !isDragOver && (
                                    <div className="flex items-center space-x-3 bg-white rounded-lg px-6 py-3 shadow-md border-2 border-psico-verde-apoyo">
                                        <svg className="w-6 h-6 text-psico-verde-apoyo" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <span className="text-sm font-semibold text-psico-gris-oscuro">{file.name}</span>
                                        <button
                                            onClick={() => {
                                                setFile(null);
                                                setPreview([]);
                                                setResults(null);
                                                setError('');
                                            }}
                                            className="text-red-500 hover:text-red-700 ml-2 p-1 rounded-full hover:bg-red-50 transition-colors duration-200"
                                            title="Remover archivo"
                                        >
                                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {error && <ErrorMessage message={error} />}
                    </div>
                </Card>

                {/* Vista previa de datos */}
                {preview.length > 0 && (
                    <Card 
                        variant="psico"
                        title="👁️ Vista Previa"
                        subtitle="Primeras 5 filas del archivo CSV"
                    >
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gradient-to-r from-psico-azul-principal to-psico-azul-claro">
                                    <tr>
                                        {Object.keys(preview[0]).map((key) => (
                                            <th
                                                key={key}
                                                className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider"
                                            >
                                                {key}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {preview.map((row, index) => (
                                        <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-psico-azul-suave'}>
                                            {Object.values(row).map((value, cellIndex) => (
                                                <td
                                                    key={cellIndex}
                                                    className="px-6 py-4 whitespace-nowrap text-sm text-psico-gris-oscuro"
                                                >
                                                    {value || <span className="text-psico-gris-medio italic">vacío</span>}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        
                        {file && (
                            <div className="flex justify-center mt-6">
                                <Button
                                    onClick={handleUpload}
                                    disabled={loading}
                                    variant="primary"
                                    size="lg"
                                    icon={loading ? undefined : 
                                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 12l3 3m0 0l3-3m-3 3V9" />
                                        </svg>
                                    }
                                    loading={loading}
                                >
                                    {loading ? 'Procesando usuarios...' : 'Cargar Usuarios'}
                                </Button>
                            </div>
                        )}
                    </Card>
                )}

                {/* Resultados de la carga */}
                {results && (
                    <Card 
                        variant="psico"
                        title="📊 Resultados de la Carga"
                        subtitle="Resumen del proceso de importación"
                    >
                        <div className="space-y-6">
                            {/* Métricas de resumen */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div className="bg-gradient-to-r from-psico-verde-apoyo to-green-500 rounded-xl p-6 text-white shadow-lg">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-green-100 text-sm font-medium">
                                                Exitosos
                                            </p>
                                            <p className="text-3xl font-bold">
                                                {results.exitosos.length}
                                            </p>
                                        </div>
                                        <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                                            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-gradient-to-r from-red-500 to-red-600 rounded-xl p-6 text-white shadow-lg">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-red-100 text-sm font-medium">
                                                Errores
                                            </p>
                                            <p className="text-3xl font-bold">
                                                {results.errores.length}
                                            </p>
                                        </div>
                                        <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                                            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-gradient-to-r from-psico-azul-principal to-psico-azul-claro rounded-xl p-6 text-white shadow-lg">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="text-blue-100 text-sm font-medium">
                                                Total Procesados
                                            </p>
                                            <p className="text-3xl font-bold">
                                                {results.total}
                                            </p>
                                        </div>
                                        <div className="w-12 h-12 bg-white bg-opacity-20 rounded-full flex items-center justify-center">
                                            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                                                <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                                            </svg>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Tabla de usuarios exitosos */}
                            {results.exitosos.length > 0 && (
                                <div className="bg-green-50 rounded-lg p-6">
                                    <h4 className="text-lg font-semibold text-psico-verde-apoyo mb-4 flex items-center">
                                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        Usuarios Creados Exitosamente
                                    </h4>
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full divide-y divide-gray-200 bg-white rounded-lg shadow-sm">
                                            <thead className="bg-psico-verde-apoyo">
                                                <tr>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                                                        Fila
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                                                        Nombre
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                                                        Email
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                                                        Tipo
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                                                        Dependencia
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="bg-white divide-y divide-gray-200">
                                                {results.exitosos.map((usuario, index) => (
                                                    <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-green-50'}>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-psico-gris-oscuro font-medium">
                                                            {usuario.fila}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-psico-gris-oscuro">
                                                            {usuario.nombre}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-psico-gris-oscuro">
                                                            {usuario.email}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap">
                                                            <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-psico-azul-suave text-psico-azul-principal">
                                                                {usuario.tipo_usuario}
                                                            </span>
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-psico-gris-oscuro">
                                                            {usuario.dependencia || 
                                                                <span className="text-psico-gris-medio italic">No asignada</span>
                                                            }
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}

                            {/* Tabla de errores */}
                            {results.errores.length > 0 && (
                                <div className="bg-red-50 rounded-lg p-6">
                                    <h4 className="text-lg font-semibold text-red-700 mb-4 flex items-center">
                                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16c-.77.833.192 2.5 1.732 2.5z" />
                                        </svg>
                                        Errores Encontrados
                                    </h4>
                                    <div className="overflow-x-auto">
                                        <table className="min-w-full divide-y divide-gray-200 bg-white rounded-lg shadow-sm">
                                            <thead className="bg-red-600">
                                                <tr>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                                                        Fila
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                                                        Email
                                                    </th>
                                                    <th className="px-6 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">
                                                        Error
                                                    </th>
                                                </tr>
                                            </thead>
                                            <tbody className="bg-white divide-y divide-gray-200">
                                                {results.errores.map((error, index) => (
                                                    <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-red-50'}>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-psico-gris-oscuro font-medium">
                                                            {error.fila}
                                                        </td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-psico-gris-oscuro">
                                                            {error.email}
                                                        </td>
                                                        <td className="px-6 py-4 text-sm text-red-600">
                                                            <div className="flex items-start">
                                                                <svg className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                                </svg>
                                                                <span>{error.error}</span>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            )}
                        </div>
                    </Card>
                )}
            </div>
        </PageLayout>
    );
};

export default BulkUserUpload;
