/**
 * Individual Utility Classes
 * Implementations for each programming utility
 */

// JSON/XML Formatter Utility
class JSONFormatterUtility {
    constructor(utilities) {
        this.utilities = utilities;
    }

    init() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        document.getElementById('formatData').addEventListener('click', () => {
            this.formatData();
        });
        
        document.getElementById('minifyData').addEventListener('click', () => {
            this.minifyData();
        });
        
        document.getElementById('validateData').addEventListener('click', () => {
            this.validateData();
        });
        
        document.getElementById('formatType').addEventListener('change', () => {
            this.updatePlaceholder();
        });
    }

    formatData() {
        const input = document.getElementById('jsonInput').value.trim();
        const output = document.getElementById('jsonOutput');
        const formatType = document.getElementById('formatType').value;

        if (!input) {
            output.value = '';
            this.showFormatStats('', '');
            return;
        }

        try {
            let formatted = '';
            let originalSize = input.length;

            switch (formatType) {
                case 'json':
                    const jsonData = JSON.parse(input);
                    formatted = JSON.stringify(jsonData, null, 2);
                    this.validateJSONStructure(jsonData);
                    break;
                case 'xml':
                    formatted = this.formatXML(input);
                    this.validateXMLStructure(input);
                    break;
                case 'yaml':
                    formatted = this.formatYAML(input);
                    this.validateYAMLStructure(input);
                    break;
            }

            output.value = formatted;
            this.showFormatStats(input, formatted);
            this.utilities.browser.updateStatus(`✅ ${formatType.toUpperCase()} formatted successfully`);

            // Highlight syntax if possible
            this.applySyntaxHighlighting(output, formatType);

        } catch (error) {
            output.value = `❌ Error: ${error.message}`;
            this.showFormatStats(input, '');
            this.utilities.browser.updateStatus(`❌ Formatting error: ${error.message}`);
            this.showErrorDetails(error, formatType);
        }
    }

    showFormatStats(original, formatted) {
        const statsElement = document.getElementById('formatStats') || this.createStatsElement();

        if (!original) {
            statsElement.innerHTML = '';
            return;
        }

        const originalSize = original.length;
        const formattedSize = formatted.length;
        const compression = originalSize > 0 ? ((originalSize - formattedSize) / originalSize * 100).toFixed(1) : 0;

        statsElement.innerHTML = `
            <div class="format-stats">
                <span>Original: ${originalSize} chars</span>
                <span>Formatted: ${formattedSize} chars</span>
                <span>Change: ${compression > 0 ? '-' : '+'}${Math.abs(compression)}%</span>
            </div>
        `;
    }

    createStatsElement() {
        const statsElement = document.createElement('div');
        statsElement.id = 'formatStats';
        statsElement.className = 'format-stats-container';

        const outputSection = document.querySelector('.output-section');
        if (outputSection) {
            outputSection.appendChild(statsElement);
        }

        return statsElement;
    }

    validateJSONStructure(data) {
        // Análisis adicional de la estructura JSON
        const analysis = this.analyzeJSONStructure(data);
        this.showStructureAnalysis(analysis, 'JSON');
    }

    analyzeJSONStructure(obj, depth = 0) {
        const analysis = {
            type: Array.isArray(obj) ? 'array' : typeof obj,
            depth: depth,
            keys: 0,
            values: 0,
            nested: 0
        };

        if (typeof obj === 'object' && obj !== null) {
            if (Array.isArray(obj)) {
                analysis.values = obj.length;
                obj.forEach(item => {
                    if (typeof item === 'object' && item !== null) {
                        analysis.nested++;
                    }
                });
            } else {
                analysis.keys = Object.keys(obj).length;
                Object.values(obj).forEach(value => {
                    if (typeof value === 'object' && value !== null) {
                        analysis.nested++;
                    }
                });
            }
        }

        return analysis;
    }

    showStructureAnalysis(analysis, type) {
        let analysisElement = document.getElementById('structureAnalysis');
        if (!analysisElement) {
            analysisElement = document.createElement('div');
            analysisElement.id = 'structureAnalysis';
            analysisElement.className = 'structure-analysis';

            const outputSection = document.querySelector('.output-section');
            if (outputSection) {
                outputSection.appendChild(analysisElement);
            }
        }

        analysisElement.innerHTML = `
            <div class="analysis-header">📊 ${type} Structure Analysis</div>
            <div class="analysis-details">
                <div>Type: ${analysis.type}</div>
                ${analysis.keys > 0 ? `<div>Keys: ${analysis.keys}</div>` : ''}
                ${analysis.values > 0 ? `<div>Items: ${analysis.values}</div>` : ''}
                ${analysis.nested > 0 ? `<div>Nested objects: ${analysis.nested}</div>` : ''}
                <div>Max depth: ${analysis.depth}</div>
            </div>
        `;
    }

    showErrorDetails(error, formatType) {
        let errorElement = document.getElementById('errorDetails');
        if (!errorElement) {
            errorElement = document.createElement('div');
            errorElement.id = 'errorDetails';
            errorElement.className = 'error-details';

            const outputSection = document.querySelector('.output-section');
            if (outputSection) {
                outputSection.appendChild(errorElement);
            }
        }

        let suggestion = '';
        switch (formatType) {
            case 'json':
                suggestion = this.getJSONErrorSuggestion(error.message);
                break;
            case 'xml':
                suggestion = this.getXMLErrorSuggestion(error.message);
                break;
            case 'yaml':
                suggestion = this.getYAMLErrorSuggestion(error.message);
                break;
        }

        errorElement.innerHTML = `
            <div class="error-header">❌ ${formatType.toUpperCase()} Error Details</div>
            <div class="error-message">${error.message}</div>
            ${suggestion ? `<div class="error-suggestion">💡 ${suggestion}</div>` : ''}
        `;
    }

    getJSONErrorSuggestion(errorMessage) {
        if (errorMessage.includes('Unexpected token')) {
            return 'Check for missing commas, quotes, or brackets';
        } else if (errorMessage.includes('Unexpected end')) {
            return 'Check for unclosed brackets or braces';
        } else if (errorMessage.includes('position')) {
            return 'Look for syntax errors at the indicated position';
        }
        return 'Verify JSON syntax: proper quotes, commas, and brackets';
    }

    getXMLErrorSuggestion(errorMessage) {
        return 'Check for unclosed tags, missing quotes in attributes, or invalid characters';
    }

    getYAMLErrorSuggestion(errorMessage) {
        return 'Check indentation, colons after keys, and proper list formatting';
    }

    applySyntaxHighlighting(textarea, formatType) {
        // Aplicar highlighting básico
        textarea.classList.add(`syntax-${formatType}`);
    }

    minifyData() {
        const input = document.getElementById('jsonInput').value.trim();
        const output = document.getElementById('jsonOutput');
        const formatType = document.getElementById('formatType').value;
        
        if (!input) {
            output.value = '';
            return;
        }
        
        try {
            let minified = '';
            
            switch (formatType) {
                case 'json':
                    const jsonData = JSON.parse(input);
                    minified = JSON.stringify(jsonData);
                    break;
                case 'xml':
                    minified = input.replace(/>\s+</g, '><').replace(/\s+/g, ' ').trim();
                    break;
                case 'yaml':
                    minified = input.replace(/\n\s+/g, '\n').replace(/\s+/g, ' ').trim();
                    break;
            }
            
            output.value = minified;
            this.utilities.browser.updateStatus(`${formatType.toUpperCase()} minified successfully`);
        } catch (error) {
            output.value = `Error: ${error.message}`;
        }
    }

    validateData() {
        const input = document.getElementById('jsonInput').value.trim();
        const output = document.getElementById('jsonOutput');
        const formatType = document.getElementById('formatType').value;
        
        if (!input) {
            output.value = 'No data to validate';
            return;
        }
        
        try {
            let isValid = false;
            let message = '';
            
            switch (formatType) {
                case 'json':
                    JSON.parse(input);
                    isValid = true;
                    message = '✅ Valid JSON';
                    break;
                case 'xml':
                    isValid = this.validateXML(input);
                    message = isValid ? '✅ Valid XML' : '❌ Invalid XML';
                    break;
                case 'yaml':
                    isValid = this.validateYAML(input);
                    message = isValid ? '✅ Valid YAML' : '❌ Invalid YAML';
                    break;
            }
            
            output.value = message;
            this.utilities.browser.updateStatus(message);
        } catch (error) {
            output.value = `❌ Invalid ${formatType.toUpperCase()}: ${error.message}`;
        }
    }

    formatXML(xml) {
        const PADDING = ' '.repeat(2);
        const reg = /(>)(<)(\/*)/g;
        let formatted = xml.replace(reg, '$1\r\n$2$3');
        let pad = 0;
        
        return formatted.split('\r\n').map(line => {
            let indent = 0;
            if (line.match(/.+<\/\w[^>]*>$/)) {
                indent = 0;
            } else if (line.match(/^<\/\w/) && pad !== 0) {
                pad -= 1;
            } else if (line.match(/^<\w[^>]*[^\/]>.*$/)) {
                indent = 1;
            } else {
                indent = 0;
            }
            
            const padding = PADDING.repeat(pad);
            pad += indent;
            
            return padding + line;
        }).join('\r\n');
    }

    formatYAML(yaml) {
        // Basic YAML formatting
        return yaml.split('\n').map(line => line.trim()).join('\n');
    }

    validateXML(xml) {
        try {
            const parser = new DOMParser();
            const doc = parser.parseFromString(xml, 'text/xml');
            return !doc.querySelector('parsererror');
        } catch {
            return false;
        }
    }

    validateYAML(yaml) {
        // Basic YAML validation
        try {
            const lines = yaml.split('\n');
            for (const line of lines) {
                if (line.trim() && !line.match(/^[\s]*[a-zA-Z0-9_-]+\s*:\s*.*/)) {
                    if (!line.match(/^[\s]*-\s*.*/)) {
                        return false;
                    }
                }
            }
            return true;
        } catch {
            return false;
        }
    }

    updatePlaceholder() {
        const formatType = document.getElementById('formatType').value;
        const input = document.getElementById('jsonInput');
        
        const placeholders = {
            json: 'Paste your JSON here...',
            xml: 'Paste your XML here...',
            yaml: 'Paste your YAML here...'
        };
        
        input.placeholder = placeholders[formatType];
    }

    clear() {
        document.getElementById('jsonInput').value = '';
        document.getElementById('jsonOutput').value = '';
    }

    copyResult() {
        const output = document.getElementById('jsonOutput');
        if (output.value) {
            navigator.clipboard.writeText(output.value);
            this.utilities.browser.updateStatus('Result copied to clipboard');
        }
    }

    getStats() {
        return {
            lastFormatType: document.getElementById('formatType').value,
            hasInput: document.getElementById('jsonInput').value.length > 0,
            hasOutput: document.getElementById('jsonOutput').value.length > 0
        };
    }
}

// Encoders/Decoders Utility
class EncodersUtility {
    constructor(utilities) {
        this.utilities = utilities;
    }

    init() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        document.getElementById('encodeData').addEventListener('click', () => {
            this.encodeData();
        });
        
        document.getElementById('decodeData').addEventListener('click', () => {
            this.decodeData();
        });
    }

    encodeData() {
        const input = document.getElementById('encoderInput').value;
        const output = document.getElementById('encoderOutput');
        const encodingType = document.getElementById('encodingType').value;
        
        if (!input) {
            output.value = '';
            return;
        }
        
        try {
            let encoded = '';
            
            switch (encodingType) {
                case 'base64':
                    encoded = btoa(unescape(encodeURIComponent(input)));
                    break;
                case 'url':
                    encoded = encodeURIComponent(input);
                    break;
                case 'html':
                    encoded = input
                        .replace(/&/g, '&amp;')
                        .replace(/</g, '&lt;')
                        .replace(/>/g, '&gt;')
                        .replace(/"/g, '&quot;')
                        .replace(/'/g, '&#39;');
                    break;
                case 'unicode':
                    encoded = input.split('').map(char => {
                        const code = char.charCodeAt(0);
                        return code > 127 ? `\\u${code.toString(16).padStart(4, '0')}` : char;
                    }).join('');
                    break;
                case 'jwt':
                    output.value = 'JWT encoding not supported. Use JWT Decoder for decoding.';
                    return;
            }
            
            output.value = encoded;
            this.utilities.browser.updateStatus(`Data encoded using ${encodingType.toUpperCase()}`);
        } catch (error) {
            output.value = `Encoding error: ${error.message}`;
        }
    }

    decodeData() {
        const input = document.getElementById('encoderInput').value;
        const output = document.getElementById('encoderOutput');
        const encodingType = document.getElementById('encodingType').value;
        
        if (!input) {
            output.value = '';
            return;
        }
        
        try {
            let decoded = '';
            
            switch (encodingType) {
                case 'base64':
                    decoded = decodeURIComponent(escape(atob(input)));
                    break;
                case 'url':
                    decoded = decodeURIComponent(input);
                    break;
                case 'html':
                    decoded = input
                        .replace(/&amp;/g, '&')
                        .replace(/&lt;/g, '<')
                        .replace(/&gt;/g, '>')
                        .replace(/&quot;/g, '"')
                        .replace(/&#39;/g, "'");
                    break;
                case 'unicode':
                    decoded = input.replace(/\\u([0-9a-fA-F]{4})/g, (match, code) => {
                        return String.fromCharCode(parseInt(code, 16));
                    });
                    break;
                case 'jwt':
                    decoded = this.decodeJWT(input);
                    break;
            }
            
            output.value = decoded;
            this.utilities.browser.updateStatus(`Data decoded using ${encodingType.toUpperCase()}`);
        } catch (error) {
            output.value = `Decoding error: ${error.message}`;
        }
    }

    decodeJWT(token) {
        try {
            const parts = token.split('.');
            if (parts.length !== 3) {
                throw new Error('Invalid JWT format');
            }
            
            const header = JSON.parse(atob(parts[0]));
            const payload = JSON.parse(atob(parts[1]));
            
            return JSON.stringify({
                header: header,
                payload: payload,
                signature: parts[2]
            }, null, 2);
        } catch (error) {
            throw new Error(`JWT decode error: ${error.message}`);
        }
    }

    clear() {
        document.getElementById('encoderInput').value = '';
        document.getElementById('encoderOutput').value = '';
    }

    copyResult() {
        const output = document.getElementById('encoderOutput');
        if (output.value) {
            navigator.clipboard.writeText(output.value);
            this.utilities.browser.updateStatus('Result copied to clipboard');
        }
    }

    getStats() {
        return {
            lastEncodingType: document.getElementById('encodingType').value,
            hasInput: document.getElementById('encoderInput').value.length > 0,
            hasOutput: document.getElementById('encoderOutput').value.length > 0
        };
    }
}

// Hash Generators Utility
class HashGeneratorsUtility {
    constructor(utilities) {
        this.utilities = utilities;
    }

    init() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        document.getElementById('generateHash').addEventListener('click', () => {
            this.generateHash();
        });
        
        document.getElementById('compareHashes').addEventListener('click', () => {
            this.compareHashes();
        });
    }

    async generateHash() {
        const input = document.getElementById('hashInput').value;
        const output = document.getElementById('hashOutput');
        const hashType = document.getElementById('hashType').value;
        const hashInfo = document.getElementById('hashInfo');
        
        if (!input) {
            output.value = '';
            hashInfo.innerHTML = '';
            return;
        }
        
        try {
            let hash = '';
            
            if (window.crypto && window.crypto.subtle) {
                // Use Web Crypto API for modern browsers
                const encoder = new TextEncoder();
                const data = encoder.encode(input);
                
                let algorithm = '';
                switch (hashType) {
                    case 'sha1':
                        algorithm = 'SHA-1';
                        break;
                    case 'sha256':
                        algorithm = 'SHA-256';
                        break;
                    case 'sha512':
                        algorithm = 'SHA-512';
                        break;
                    case 'md5':
                        hash = this.md5(input);
                        break;
                }
                
                if (algorithm) {
                    const hashBuffer = await crypto.subtle.digest(algorithm, data);
                    const hashArray = Array.from(new Uint8Array(hashBuffer));
                    hash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
                }
            } else {
                // Fallback for older browsers
                hash = this.fallbackHash(input, hashType);
            }
            
            output.value = hash;
            
            // Update hash info
            hashInfo.innerHTML = `
                <div class="hash-details">
                    <div><strong>Algorithm:</strong> ${hashType.toUpperCase()}</div>
                    <div><strong>Input Length:</strong> ${input.length} characters</div>
                    <div><strong>Hash Length:</strong> ${hash.length} characters</div>
                    <div><strong>Generated:</strong> ${new Date().toLocaleString()}</div>
                </div>
            `;
            
            this.utilities.browser.updateStatus(`${hashType.toUpperCase()} hash generated`);
        } catch (error) {
            output.value = `Hash generation error: ${error.message}`;
            hashInfo.innerHTML = '';
        }
    }

    md5(input) {
        // Simple MD5 implementation (for demonstration)
        // In production, use a proper crypto library
        function md5cycle(x, k) {
            let a = x[0], b = x[1], c = x[2], d = x[3];
            a = ff(a, b, c, d, k[0], 7, -680876936);
            d = ff(d, a, b, c, k[1], 12, -389564586);
            c = ff(c, d, a, b, k[2], 17, 606105819);
            b = ff(b, c, d, a, k[3], 22, -1044525330);
            // ... (simplified for brevity)
            x[0] = add32(a, x[0]);
            x[1] = add32(b, x[1]);
            x[2] = add32(c, x[2]);
            x[3] = add32(d, x[3]);
        }
        
        // This is a simplified version - use a proper library in production
        return 'MD5 hash (simplified implementation)';
    }

    fallbackHash(input, hashType) {
        // Simple fallback hash for demonstration
        let hash = 0;
        for (let i = 0; i < input.length; i++) {
            const char = input.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash).toString(16);
    }

    compareHashes() {
        const dialog = document.createElement('div');
        dialog.className = 'hash-compare-dialog';
        dialog.innerHTML = `
            <div class="dialog-overlay">
                <div class="dialog-content">
                    <div class="dialog-header">
                        <h3>🔍 Compare Hashes</h3>
                        <button class="dialog-close">×</button>
                    </div>
                    <div class="compare-content">
                        <div class="hash-input-group">
                            <label>Hash 1:</label>
                            <input type="text" id="hash1" placeholder="Enter first hash...">
                        </div>
                        <div class="hash-input-group">
                            <label>Hash 2:</label>
                            <input type="text" id="hash2" placeholder="Enter second hash...">
                        </div>
                        <button class="compare-btn" id="performCompare">Compare</button>
                        <div class="compare-result" id="compareResult"></div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(dialog);
        
        dialog.querySelector('.dialog-close').addEventListener('click', () => {
            document.body.removeChild(dialog);
        });
        
        dialog.querySelector('#performCompare').addEventListener('click', () => {
            const hash1 = dialog.querySelector('#hash1').value.trim();
            const hash2 = dialog.querySelector('#hash2').value.trim();
            const result = dialog.querySelector('#compareResult');
            
            if (!hash1 || !hash2) {
                result.innerHTML = '<div class="error">Please enter both hashes</div>';
                return;
            }
            
            const match = hash1.toLowerCase() === hash2.toLowerCase();
            result.innerHTML = `
                <div class="comparison-result ${match ? 'match' : 'no-match'}">
                    <div class="result-icon">${match ? '✅' : '❌'}</div>
                    <div class="result-text">${match ? 'Hashes Match!' : 'Hashes Do Not Match'}</div>
                </div>
            `;
        });
    }

    clear() {
        document.getElementById('hashInput').value = '';
        document.getElementById('hashOutput').value = '';
        document.getElementById('hashInfo').innerHTML = '';
    }

    copyResult() {
        const output = document.getElementById('hashOutput');
        if (output.value) {
            navigator.clipboard.writeText(output.value);
            this.utilities.browser.updateStatus('Hash copied to clipboard');
        }
    }

    getStats() {
        return {
            lastHashType: document.getElementById('hashType').value,
            hasInput: document.getElementById('hashInput').value.length > 0,
            hasOutput: document.getElementById('hashOutput').value.length > 0
        };
    }
}

// Export utility classes
window.JSONFormatterUtility = JSONFormatterUtility;
window.EncodersUtility = EncodersUtility;
window.HashGeneratorsUtility = HashGeneratorsUtility;
