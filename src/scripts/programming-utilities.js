/**
 * Programming Utilities Collection
 * Essential developer tools and utilities
 */

class ProgrammingUtilities {
    constructor(browser) {
        this.browser = browser;
        this.isOpen = false;
        this.activeUtility = 'json-formatter';
        this.utilities = new Map();
    }

    async init() {
        console.log('🔧 Inicializando Utilidades de Programación...');
        
        this.createUtilitiesUI();
        this.initializeUtilities();
        this.setupEventListeners();
        this.setupKeyboardShortcuts();
        
        console.log('✅ Utilidades de Programación iniciadas');
    }

    createUtilitiesUI() {
        const utilitiesContainer = document.createElement('div');
        utilitiesContainer.id = 'programmingUtilities';
        utilitiesContainer.className = 'programming-utilities';
        utilitiesContainer.innerHTML = `
            <div class="utilities-header">
                <div class="utilities-tabs">
                    <div class="utility-tab active" data-utility="json-formatter">
                        <span class="tab-icon">📋</span>
                        <span class="tab-name">JSON/XML</span>
                    </div>
                    <div class="utility-tab" data-utility="encoders">
                        <span class="tab-icon">🔐</span>
                        <span class="tab-name">Encoders</span>
                    </div>
                    <div class="utility-tab" data-utility="hash-generators">
                        <span class="tab-icon">🔑</span>
                        <span class="tab-name">Hash</span>
                    </div>
                    <div class="utility-tab" data-utility="regex-tester">
                        <span class="tab-icon">🔍</span>
                        <span class="tab-name">Regex</span>
                    </div>
                    <div class="utility-tab" data-utility="color-picker">
                        <span class="tab-icon">🎨</span>
                        <span class="tab-name">Colors</span>
                    </div>
                    <div class="utility-tab" data-utility="text-generators">
                        <span class="tab-icon">📝</span>
                        <span class="tab-name">Text Gen</span>
                    </div>
                    <div class="utility-tab" data-utility="qr-generator">
                        <span class="tab-icon">📱</span>
                        <span class="tab-name">QR Code</span>
                    </div>
                    <div class="utility-tab" data-utility="image-tools">
                        <span class="tab-icon">🖼️</span>
                        <span class="tab-name">Images</span>
                    </div>
                </div>
                <div class="utilities-controls">
                    <button class="utility-btn" id="clearUtility" title="Limpiar">🗑️</button>
                    <button class="utility-btn" id="copyResult" title="Copiar Resultado">📋</button>
                    <button class="utility-btn" id="closeUtilities" title="Cerrar">✖️</button>
                </div>
            </div>
            <div class="utilities-content">
                <!-- JSON/XML Formatter -->
                <div class="utility-panel active" id="jsonFormatterPanel">
                    <div class="utility-toolbar">
                        <select id="formatType">
                            <option value="json">JSON</option>
                            <option value="xml">XML</option>
                            <option value="yaml">YAML</option>
                        </select>
                        <button class="format-btn" id="formatData">✨ Format</button>
                        <button class="format-btn" id="minifyData">📦 Minify</button>
                        <button class="format-btn" id="validateData">✅ Validate</button>
                    </div>
                    <div class="utility-content">
                        <div class="input-section">
                            <h4>Input</h4>
                            <textarea id="jsonInput" placeholder="Paste your JSON/XML here..."></textarea>
                        </div>
                        <div class="output-section">
                            <h4>Output</h4>
                            <textarea id="jsonOutput" readonly></textarea>
                        </div>
                    </div>
                </div>

                <!-- Encoders/Decoders -->
                <div class="utility-panel" id="encodersPanel">
                    <div class="utility-toolbar">
                        <select id="encodingType">
                            <option value="base64">Base64</option>
                            <option value="url">URL Encoding</option>
                            <option value="html">HTML Entities</option>
                            <option value="unicode">Unicode</option>
                            <option value="jwt">JWT Decoder</option>
                        </select>
                        <button class="encode-btn" id="encodeData">🔐 Encode</button>
                        <button class="encode-btn" id="decodeData">🔓 Decode</button>
                    </div>
                    <div class="utility-content">
                        <div class="input-section">
                            <h4>Input</h4>
                            <textarea id="encoderInput" placeholder="Enter text to encode/decode..."></textarea>
                        </div>
                        <div class="output-section">
                            <h4>Output</h4>
                            <textarea id="encoderOutput" readonly></textarea>
                        </div>
                    </div>
                </div>

                <!-- Hash Generators -->
                <div class="utility-panel" id="hashGeneratorsPanel">
                    <div class="utility-toolbar">
                        <select id="hashType">
                            <option value="md5">MD5</option>
                            <option value="sha1">SHA-1</option>
                            <option value="sha256">SHA-256</option>
                            <option value="sha512">SHA-512</option>
                        </select>
                        <button class="hash-btn" id="generateHash">🔑 Generate Hash</button>
                        <button class="hash-btn" id="compareHashes">🔍 Compare</button>
                    </div>
                    <div class="utility-content">
                        <div class="input-section">
                            <h4>Input Text</h4>
                            <textarea id="hashInput" placeholder="Enter text to hash..."></textarea>
                        </div>
                        <div class="output-section">
                            <h4>Hash Output</h4>
                            <textarea id="hashOutput" readonly></textarea>
                            <div class="hash-info" id="hashInfo"></div>
                        </div>
                    </div>
                </div>

                <!-- Regex Tester -->
                <div class="utility-panel" id="regexTesterPanel">
                    <div class="utility-toolbar">
                        <input type="text" id="regexPattern" placeholder="Enter regex pattern..." value="\\d+">
                        <div class="regex-flags">
                            <label><input type="checkbox" id="flagGlobal" checked> g</label>
                            <label><input type="checkbox" id="flagIgnoreCase"> i</label>
                            <label><input type="checkbox" id="flagMultiline"> m</label>
                        </div>
                        <button class="regex-btn" id="testRegex">🔍 Test</button>
                        <button class="regex-btn" id="replaceRegex">🔄 Replace</button>
                    </div>
                    <div class="utility-content">
                        <div class="input-section">
                            <h4>Test String</h4>
                            <textarea id="regexTestString" placeholder="Enter test string...">Hello 123 World 456</textarea>
                            <div class="replace-section">
                                <h4>Replace With</h4>
                                <input type="text" id="regexReplacement" placeholder="Replacement text...">
                            </div>
                        </div>
                        <div class="output-section">
                            <h4>Results</h4>
                            <div class="regex-results" id="regexResults"></div>
                            <div class="regex-matches" id="regexMatches"></div>
                        </div>
                    </div>
                </div>

                <!-- Color Picker -->
                <div class="utility-panel" id="colorPickerPanel">
                    <div class="utility-toolbar">
                        <button class="color-btn" id="generatePalette">🎨 Generate Palette</button>
                        <button class="color-btn" id="extractColors">🖼️ Extract from Image</button>
                        <button class="color-btn" id="colorHarmony">🌈 Color Harmony</button>
                    </div>
                    <div class="utility-content">
                        <div class="color-picker-main">
                            <div class="color-input-section">
                                <input type="color" id="colorPicker" value="#007acc">
                                <div class="color-inputs">
                                    <div class="color-input-group">
                                        <label>HEX</label>
                                        <input type="text" id="hexInput" value="#007acc">
                                    </div>
                                    <div class="color-input-group">
                                        <label>RGB</label>
                                        <input type="text" id="rgbInput" value="rgb(0, 122, 204)">
                                    </div>
                                    <div class="color-input-group">
                                        <label>HSL</label>
                                        <input type="text" id="hslInput" value="hsl(210, 100%, 40%)">
                                    </div>
                                </div>
                            </div>
                            <div class="color-palette" id="colorPalette"></div>
                            <div class="color-history" id="colorHistory"></div>
                        </div>
                    </div>
                </div>

                <!-- Text Generators -->
                <div class="utility-panel" id="textGeneratorsPanel">
                    <div class="utility-toolbar">
                        <select id="textType">
                            <option value="lorem">Lorem Ipsum</option>
                            <option value="uuid">UUID</option>
                            <option value="password">Password</option>
                            <option value="fake-data">Fake Data</option>
                        </select>
                        <button class="text-btn" id="generateText">📝 Generate</button>
                        <button class="text-btn" id="copyGenerated">📋 Copy</button>
                    </div>
                    <div class="utility-content">
                        <div class="generator-options" id="generatorOptions">
                            <div class="option-group">
                                <label>Count:</label>
                                <input type="number" id="generateCount" value="3" min="1" max="100">
                            </div>
                            <div class="option-group">
                                <label>Type:</label>
                                <select id="generateSubtype">
                                    <option value="paragraphs">Paragraphs</option>
                                    <option value="sentences">Sentences</option>
                                    <option value="words">Words</option>
                                </select>
                            </div>
                        </div>
                        <div class="output-section">
                            <h4>Generated Text</h4>
                            <textarea id="generatedText" readonly></textarea>
                        </div>
                    </div>
                </div>

                <!-- QR Code Generator -->
                <div class="utility-panel" id="qrGeneratorPanel">
                    <div class="utility-toolbar">
                        <select id="qrType">
                            <option value="text">Text</option>
                            <option value="url">URL</option>
                            <option value="email">Email</option>
                            <option value="phone">Phone</option>
                            <option value="wifi">WiFi</option>
                        </select>
                        <button class="qr-btn" id="generateQR">📱 Generate QR</button>
                        <button class="qr-btn" id="downloadQR">💾 Download</button>
                    </div>
                    <div class="utility-content">
                        <div class="input-section">
                            <h4>QR Code Data</h4>
                            <textarea id="qrInput" placeholder="Enter text or URL..."></textarea>
                            <div class="qr-options">
                                <div class="option-group">
                                    <label>Size:</label>
                                    <select id="qrSize">
                                        <option value="200">200x200</option>
                                        <option value="300" selected>300x300</option>
                                        <option value="400">400x400</option>
                                        <option value="500">500x500</option>
                                    </select>
                                </div>
                                <div class="option-group">
                                    <label>Error Correction:</label>
                                    <select id="qrErrorCorrection">
                                        <option value="L">Low</option>
                                        <option value="M" selected>Medium</option>
                                        <option value="Q">Quartile</option>
                                        <option value="H">High</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                        <div class="output-section">
                            <h4>QR Code</h4>
                            <div class="qr-output" id="qrOutput">
                                <canvas id="qrCanvas" width="300" height="300"></canvas>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Image Tools -->
                <div class="utility-panel" id="imageToolsPanel">
                    <div class="utility-toolbar">
                        <input type="file" id="imageInput" accept="image/*" style="display: none;">
                        <button class="image-btn" id="selectImage">📁 Select Image</button>
                        <button class="image-btn" id="optimizeImage">⚡ Optimize</button>
                        <button class="image-btn" id="resizeImage">📏 Resize</button>
                        <button class="image-btn" id="convertImage">🔄 Convert</button>
                    </div>
                    <div class="utility-content">
                        <div class="image-input-section">
                            <div class="image-preview" id="imagePreview">
                                <div class="drop-zone" id="dropZone">
                                    <p>Drop image here or click to select</p>
                                </div>
                            </div>
                            <div class="image-options">
                                <div class="option-group">
                                    <label>Quality:</label>
                                    <input type="range" id="imageQuality" min="10" max="100" value="80">
                                    <span id="qualityValue">80%</span>
                                </div>
                                <div class="option-group">
                                    <label>Width:</label>
                                    <input type="number" id="imageWidth" placeholder="Auto">
                                </div>
                                <div class="option-group">
                                    <label>Height:</label>
                                    <input type="number" id="imageHeight" placeholder="Auto">
                                </div>
                                <div class="option-group">
                                    <label>Format:</label>
                                    <select id="imageFormat">
                                        <option value="jpeg">JPEG</option>
                                        <option value="png">PNG</option>
                                        <option value="webp">WebP</option>
                                    </select>
                                </div>
                            </div>
                        </div>
                        <div class="image-output-section">
                            <div class="image-result" id="imageResult"></div>
                            <div class="image-info" id="imageInfo"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Insert after advanced dev tools
        const advancedDevTools = document.getElementById('advancedDevTools');
        if (advancedDevTools) {
            advancedDevTools.parentNode.insertBefore(utilitiesContainer, advancedDevTools.nextSibling);
        } else {
            document.body.appendChild(utilitiesContainer);
        }
    }

    initializeUtilities() {
        this.utilities.set('json-formatter', new JSONFormatterUtility(this));
        this.utilities.set('encoders', new EncodersUtility(this));
        this.utilities.set('hash-generators', new HashGeneratorsUtility(this));
        this.utilities.set('regex-tester', new RegexTesterUtility(this));
        this.utilities.set('color-picker', new ColorPickerUtility(this));
        this.utilities.set('text-generators', new TextGeneratorsUtility(this));
        this.utilities.set('qr-generator', new QRGeneratorUtility(this));
        this.utilities.set('image-tools', new ImageToolsUtility(this));
        
        // Initialize all utilities
        this.utilities.forEach(utility => {
            if (utility.init) {
                utility.init();
            }
        });
    }

    setupEventListeners() {
        // Tab switching
        document.querySelectorAll('.utility-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                this.switchUtility(tab.dataset.utility);
            });
        });
        
        // Control buttons
        document.getElementById('closeUtilities').addEventListener('click', () => {
            this.close();
        });
        
        document.getElementById('clearUtility').addEventListener('click', () => {
            this.clearActiveUtility();
        });
        
        document.getElementById('copyResult').addEventListener('click', () => {
            this.copyResult();
        });
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+Shift+U - Toggle Utilities
            if (e.ctrlKey && e.shiftKey && e.key === 'U') {
                e.preventDefault();
                this.toggle();
            }
        });
    }

    toggle() {
        if (this.isOpen) {
            this.close();
        } else {
            this.open();
        }
    }

    open() {
        const utilities = document.getElementById('programmingUtilities');
        if (utilities) {
            utilities.classList.add('open');
            this.isOpen = true;
            this.browser.updateStatus('Programming Utilities abierto');
        }
    }

    close() {
        const utilities = document.getElementById('programmingUtilities');
        if (utilities) {
            utilities.classList.remove('open');
            this.isOpen = false;
            this.browser.updateStatus('Programming Utilities cerrado');
        }
    }

    switchUtility(utilityName) {
        // Deactivate current utility
        document.querySelectorAll('.utility-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelectorAll('.utility-panel').forEach(panel => {
            panel.classList.remove('active');
        });
        
        // Activate new utility
        document.querySelector(`[data-utility="${utilityName}"]`).classList.add('active');
        document.getElementById(`${utilityName.replace('-', '')}Panel`).classList.add('active');
        
        this.activeUtility = utilityName;
        
        // Initialize utility if needed
        const utility = this.utilities.get(utilityName);
        if (utility && utility.onActivate) {
            utility.onActivate();
        }
    }

    clearActiveUtility() {
        const utility = this.utilities.get(this.activeUtility);
        if (utility && utility.clear) {
            utility.clear();
        }
    }

    copyResult() {
        const utility = this.utilities.get(this.activeUtility);
        if (utility && utility.copyResult) {
            utility.copyResult();
        }
    }

    getStats() {
        return {
            isOpen: this.isOpen,
            activeUtility: this.activeUtility,
            totalUtilities: this.utilities.size,
            utilityStats: Object.fromEntries(
                Array.from(this.utilities.entries()).map(([name, utility]) => [
                    name,
                    utility.getStats ? utility.getStats() : { initialized: true }
                ])
            )
        };
    }
}

// Export for global use
window.ProgrammingUtilities = ProgrammingUtilities;
