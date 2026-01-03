const fs = require('fs').promises;
const path = require('path');
const pdfParse = require('pdf-parse');

/**
 * Extract text from uploaded document
 * @param {string} filePath - Path to the uploaded file
 * @param {string} mimeType - MIME type of the file
 * @returns {Promise<string>} - Extracted text content
 */
async function extractTextFromDocument(filePath, mimeType, originalName) {
  try {
    const extension = path.extname(originalName).toLowerCase();
    
    switch (extension) {
      case '.pdf':
        return await extractPdfText(filePath);
      
      case '.txt':
      case '.md':
        return await extractPlainText(filePath);
      
      case '.doc':
      case '.docx':
        // For now, we'll handle these as plain text
        // In the future, you could add libraries like mammoth for .docx
        return await extractPlainText(filePath);
      
      default:
        throw new Error(`Tipo de archivo no soportado: ${extension}`);
    }
  } catch (error) {
    console.error('Error extracting text from document:', error);
    throw new Error(`Error procesando documento: ${error.message}`);
  }
}

/**
 * Extract text from PDF file
 */
async function extractPdfText(filePath) {
  try {
    const dataBuffer = await fs.readFile(filePath);
    const data = await pdfParse(dataBuffer);
    
    if (!data.text || data.text.trim().length === 0) {
      throw new Error('El PDF no contiene texto extraíble o está vacío');
    }
    
    return data.text.trim();
  } catch (error) {
    console.error('Error parsing PDF:', error);
    throw new Error(`Error procesando PDF: ${error.message}`);
  }
}

/**
 * Extract text from plain text files
 */
async function extractPlainText(filePath) {
  try {
    const content = await fs.readFile(filePath, 'utf-8');
    
    if (!content || content.trim().length === 0) {
      throw new Error('El archivo está vacío');
    }
    
    return content.trim();
  } catch (error) {
    console.error('Error reading text file:', error);
    throw new Error(`Error leyendo archivo de texto: ${error.message}`);
  }
}

/**
 * Clean up uploaded file
 */
async function cleanupFile(filePath) {
  try {
    await fs.unlink(filePath);
    console.log(`🗑️ Archivo temporal eliminado: ${filePath}`);
  } catch (error) {
    console.error('Error cleaning up file:', error);
  }
}

/**
 * Prepare context text for agent
 * Combines the extracted document text with instructions for the AI
 */
function prepareContextForAgent(extractedText, originalFilename) {
  const contextPrefix = `
CONTEXTO DOCUMENTAL:
El siguiente contenido ha sido extraído del documento "${originalFilename}" y debe ser utilizado como contexto de referencia para responder consultas relacionadas. Este contenido NO debe ser citado literalmente a menos que se solicite específicamente, pero debe informar tus respuestas.

---CONTENIDO DEL DOCUMENTO---
`;

  const contextSuffix = `
---FIN DEL CONTENIDO DEL DOCUMENTO---

INSTRUCCIONES:
- Utiliza este contenido como base de conocimiento adicional
- Referencia la información cuando sea relevante para la consulta del usuario
- Si el usuario pregunta específicamente sobre el documento, puedes citar partes relevantes
- Mantén tus respuestas coherentes con el estilo y propósito definido en tu prompt principal
`;

  return contextPrefix + extractedText + contextSuffix;
}

module.exports = {
  extractTextFromDocument,
  cleanupFile,
  prepareContextForAgent
};
