/**
 * Terminal Manager
 * Real terminal functionality for executing system commands
 */

class TerminalManager {
    constructor(browser) {
        this.browser = browser;
        this.terminals = new Map();
        this.activeTerminalId = null;
        this.terminalCounter = 0;
        this.commandHistory = [];
        this.historyIndex = -1;
        this.isNativeApp = window.__TAURI__ !== undefined;
        this.currentDirectory = '';
        this.environmentVariables = new Map();
    }

    async init() {
        console.log('💻 Inicializando Terminal Manager...');
        
        await this.initializeEnvironment();
        this.setupBuiltinCommands();
        this.createDefaultTerminal();
        
        console.log('✅ Terminal Manager iniciado');
    }

    async initializeEnvironment() {
        try {
            if (this.isNativeApp) {
                // Obtener directorio actual y variables de entorno nativas
                this.currentDirectory = await window.__TAURI__.path.homeDir();
                
                // Obtener variables de entorno del sistema
                const env = await window.__TAURI__.invoke('get_environment_variables');
                Object.entries(env).forEach(([key, value]) => {
                    this.environmentVariables.set(key, value);
                });
            } else {
                // Configuración para modo web
                this.currentDirectory = '/home/user';
                this.setupWebEnvironment();
            }
        } catch (error) {
            console.error('Error inicializando entorno del terminal:', error);
            this.currentDirectory = '/home/user';
            this.setupWebEnvironment();
        }
    }

    setupWebEnvironment() {
        // Variables de entorno simuladas para modo web
        this.environmentVariables.set('HOME', '/home/user');
        this.environmentVariables.set('USER', 'user');
        this.environmentVariables.set('PATH', '/usr/local/bin:/usr/bin:/bin');
        this.environmentVariables.set('SHELL', '/bin/bash');
        this.environmentVariables.set('PWD', this.currentDirectory);
    }

    createDefaultTerminal() {
        this.createNewTerminal();
    }

    createNewTerminal(name = null) {
        this.terminalCounter++;
        const terminalId = `terminal-${this.terminalCounter}`;
        const terminalName = name || `Terminal ${this.terminalCounter}`;
        
        const terminal = {
            id: terminalId,
            name: terminalName,
            output: [],
            currentDirectory: this.currentDirectory,
            isActive: false,
            created: Date.now(),
            commandHistory: [...this.commandHistory],
            historyIndex: -1,
            environment: new Map(this.environmentVariables),
            processes: new Map()
        };
        
        this.terminals.set(terminalId, terminal);
        
        if (!this.activeTerminalId) {
            this.switchToTerminal(terminalId);
        }
        
        this.addOutput(terminalId, `Welcome to ${terminalName}`, 'system');
        this.addOutput(terminalId, `Current directory: ${terminal.currentDirectory}`, 'system');
        this.showPrompt(terminalId);
        
        return terminalId;
    }

    switchToTerminal(terminalId) {
        // Desactivar terminal anterior
        if (this.activeTerminalId) {
            const oldTerminal = this.terminals.get(this.activeTerminalId);
            if (oldTerminal) {
                oldTerminal.isActive = false;
            }
        }
        
        // Activar nuevo terminal
        const terminal = this.terminals.get(terminalId);
        if (terminal) {
            terminal.isActive = true;
            this.activeTerminalId = terminalId;
            this.updateTerminalDisplay();
        }
    }

    async executeCommand(terminalId, command) {
        const terminal = this.terminals.get(terminalId);
        if (!terminal) return;
        
        // Agregar comando al historial
        if (command.trim() && !terminal.commandHistory.includes(command)) {
            terminal.commandHistory.push(command);
            this.commandHistory.push(command);
        }
        
        // Mostrar comando ejecutado
        this.addOutput(terminalId, `${this.getPrompt(terminal)} ${command}`, 'command');
        
        try {
            // Procesar comando
            const result = await this.processCommand(terminal, command);
            
            if (result.output) {
                this.addOutput(terminalId, result.output, result.type || 'output');
            }
            
            // Actualizar directorio si cambió
            if (result.newDirectory) {
                terminal.currentDirectory = result.newDirectory;
                terminal.environment.set('PWD', result.newDirectory);
            }
            
        } catch (error) {
            this.addOutput(terminalId, `Error: ${error.message}`, 'error');
        }
        
        this.showPrompt(terminalId);
        this.updateTerminalDisplay();
    }

    async processCommand(terminal, command) {
        const trimmedCommand = command.trim();
        if (!trimmedCommand) return { output: '' };
        
        // Parsear comando y argumentos
        const parts = this.parseCommand(trimmedCommand);
        const cmd = parts[0];
        const args = parts.slice(1);
        
        // Comandos built-in
        if (this.builtinCommands.has(cmd)) {
            return await this.builtinCommands.get(cmd)(terminal, args);
        }
        
        // Comandos del sistema
        if (this.isNativeApp) {
            return await this.executeNativeCommand(terminal, cmd, args);
        } else {
            return await this.executeWebCommand(terminal, cmd, args);
        }
    }

    parseCommand(command) {
        // Parser simple para comandos con argumentos
        const parts = [];
        let current = '';
        let inQuotes = false;
        let quoteChar = '';
        
        for (let i = 0; i < command.length; i++) {
            const char = command[i];
            
            if ((char === '"' || char === "'") && !inQuotes) {
                inQuotes = true;
                quoteChar = char;
            } else if (char === quoteChar && inQuotes) {
                inQuotes = false;
                quoteChar = '';
            } else if (char === ' ' && !inQuotes) {
                if (current) {
                    parts.push(current);
                    current = '';
                }
            } else {
                current += char;
            }
        }
        
        if (current) {
            parts.push(current);
        }
        
        return parts;
    }

    setupBuiltinCommands() {
        this.builtinCommands = new Map();
        
        // Comando cd
        this.builtinCommands.set('cd', async (terminal, args) => {
            let targetDir = args[0] || terminal.environment.get('HOME');
            
            if (targetDir === '~') {
                targetDir = terminal.environment.get('HOME');
            } else if (targetDir === '..') {
                const parts = terminal.currentDirectory.split('/');
                parts.pop();
                targetDir = parts.join('/') || '/';
            } else if (!targetDir.startsWith('/')) {
                targetDir = `${terminal.currentDirectory}/${targetDir}`;
            }
            
            // Verificar si el directorio existe
            const exists = await this.directoryExists(targetDir);
            if (exists) {
                return {
                    output: '',
                    newDirectory: targetDir
                };
            } else {
                return {
                    output: `cd: ${targetDir}: No such file or directory`,
                    type: 'error'
                };
            }
        });
        
        // Comando pwd
        this.builtinCommands.set('pwd', async (terminal, args) => {
            return {
                output: terminal.currentDirectory
            };
        });
        
        // Comando ls
        this.builtinCommands.set('ls', async (terminal, args) => {
            const directory = args[0] || terminal.currentDirectory;
            const files = await this.listDirectory(directory);
            return {
                output: files.join('\n')
            };
        });
        
        // Comando clear
        this.builtinCommands.set('clear', async (terminal, args) => {
            terminal.output = [];
            return { output: '' };
        });
        
        // Comando echo
        this.builtinCommands.set('echo', async (terminal, args) => {
            return {
                output: args.join(' ')
            };
        });
        
        // Comando env
        this.builtinCommands.set('env', async (terminal, args) => {
            const envVars = Array.from(terminal.environment.entries())
                .map(([key, value]) => `${key}=${value}`)
                .sort();
            return {
                output: envVars.join('\n')
            };
        });
        
        // Comando history
        this.builtinCommands.set('history', async (terminal, args) => {
            const history = terminal.commandHistory
                .map((cmd, index) => `${index + 1}  ${cmd}`)
                .join('\n');
            return {
                output: history
            };
        });
        
        // Comando help
        this.builtinCommands.set('help', async (terminal, args) => {
            const commands = [
                'Built-in commands:',
                '  cd [directory]  - Change directory',
                '  pwd            - Print working directory',
                '  ls [directory] - List directory contents',
                '  clear          - Clear terminal',
                '  echo [text]    - Display text',
                '  env            - Show environment variables',
                '  history        - Show command history',
                '  help           - Show this help',
                '',
                'System commands (if available):',
                '  npm, node, git, python, etc.'
            ];
            return {
                output: commands.join('\n')
            };
        });
        
        // Comando npm (simulado para modo web)
        this.builtinCommands.set('npm', async (terminal, args) => {
            if (!this.isNativeApp) {
                return await this.simulateNpmCommand(terminal, args);
            }
            // En modo nativo, se ejecutará como comando del sistema
            return null;
        });
        
        // Comando node (simulado para modo web)
        this.builtinCommands.set('node', async (terminal, args) => {
            if (!this.isNativeApp) {
                return await this.simulateNodeCommand(terminal, args);
            }
            return null;
        });
    }

    async simulateNpmCommand(terminal, args) {
        const subcommand = args[0];
        
        switch (subcommand) {
            case 'init':
                return {
                    output: 'This utility will walk you through creating a package.json file.\n' +
                           'Press ^C at any time to quit.\n' +
                           'package name: (my-project)\n' +
                           'version: (1.0.0)\n' +
                           'description:\n' +
                           'entry point: (index.js)\n' +
                           'test command:\n' +
                           'git repository:\n' +
                           'keywords:\n' +
                           'author:\n' +
                           'license: (ISC)\n' +
                           'About to write package.json:\n' +
                           '{\n' +
                           '  "name": "my-project",\n' +
                           '  "version": "1.0.0",\n' +
                           '  "description": "",\n' +
                           '  "main": "index.js",\n' +
                           '  "scripts": {\n' +
                           '    "test": "echo \\"Error: no test specified\\" && exit 1"\n' +
                           '  },\n' +
                           '  "author": "",\n' +
                           '  "license": "ISC"\n' +
                           '}\n' +
                           'Is this OK? (yes) yes'
                };
            case 'install':
                const packageName = args[1] || 'dependencies';
                return {
                    output: `npm WARN deprecated ${packageName}@1.0.0\n` +
                           `added 1 package, and audited 2 packages in 2s\n` +
                           `found 0 vulnerabilities`
                };
            case 'start':
                return {
                    output: 'npm ERR! Missing script: "start"\n' +
                           'npm ERR! To see a list of scripts, run:\n' +
                           'npm ERR!   npm run'
                };
            case 'run':
                return {
                    output: 'Scripts available in package.json:\n' +
                           '  test\n' +
                           '    echo "Error: no test specified" && exit 1'
                };
            case '--version':
            case '-v':
                return {
                    output: '9.8.1'
                };
            default:
                return {
                    output: `Usage: npm <command>\n\n` +
                           `where <command> is one of:\n` +
                           `    install, init, start, run, --version\n\n` +
                           `npm <command> -h  quick help on <command>`
                };
        }
    }

    async simulateNodeCommand(terminal, args) {
        if (args.length === 0) {
            return {
                output: 'Welcome to Node.js v18.17.0.\n' +
                       'Type ".help" for more information.\n' +
                       '> (Interactive mode not available in web version)'
            };
        }
        
        const filename = args[0];
        if (filename === '--version' || filename === '-v') {
            return {
                output: 'v18.17.0'
            };
        }
        
        return {
            output: `node: can't open file '${filename}': No such file or directory`,
            type: 'error'
        };
    }

    async executeNativeCommand(terminal, cmd, args) {
        try {
            const result = await window.__TAURI__.invoke('execute_command', {
                command: cmd,
                args: args,
                workingDir: terminal.currentDirectory,
                env: Object.fromEntries(terminal.environment)
            });
            
            return {
                output: result.stdout || result.stderr,
                type: result.success ? 'output' : 'error',
                newDirectory: result.newWorkingDir
            };
        } catch (error) {
            return {
                output: `${cmd}: command not found`,
                type: 'error'
            };
        }
    }

    async executeWebCommand(terminal, cmd, args) {
        // Comandos simulados para modo web
        const webCommands = {
            'git': this.simulateGitCommand,
            'python': this.simulatePythonCommand,
            'pip': this.simulatePipCommand,
            'curl': this.simulateCurlCommand,
            'wget': this.simulateWgetCommand
        };
        
        if (webCommands[cmd]) {
            return await webCommands[cmd].call(this, terminal, args);
        }
        
        return {
            output: `${cmd}: command not found`,
            type: 'error'
        };
    }

    async simulateGitCommand(terminal, args) {
        const subcommand = args[0];
        
        switch (subcommand) {
            case 'status':
                return {
                    output: 'On branch main\n' +
                           'Your branch is up to date with \'origin/main\'.\n\n' +
                           'nothing to commit, working tree clean'
                };
            case 'log':
                return {
                    output: 'commit a1b2c3d4e5f6 (HEAD -> main, origin/main)\n' +
                           'Author: Developer <dev@example.com>\n' +
                           'Date:   Mon Oct 23 10:30:00 2023 +0000\n\n' +
                           '    Initial commit'
                };
            case 'branch':
                return {
                    output: '* main'
                };
            case '--version':
                return {
                    output: 'git version 2.34.1'
                };
            default:
                return {
                    output: `usage: git [--version] [--help] [-C <path>] [-c <name>=<value>]\n` +
                           `           [--exec-path[=<path>]] [--html-path] [--man-path] [--info-path]\n` +
                           `           [-p | --paginate | -P | --no-pager] [--no-replace-objects] [--bare]\n` +
                           `           [--git-dir=<path>] [--work-tree=<path>] [--namespace=<name>]\n` +
                           `           <command> [<args>]`
                };
        }
    }

    async simulatePythonCommand(terminal, args) {
        if (args.length === 0) {
            return {
                output: 'Python 3.9.7 (default, Oct 23 2023, 10:30:00)\n' +
                       '[GCC 9.4.0] on linux\n' +
                       'Type "help", "copyright", "credits" or "license" for more information.\n' +
                       '>>> (Interactive mode not available in web version)'
            };
        }
        
        const filename = args[0];
        if (filename === '--version' || filename === '-V') {
            return {
                output: 'Python 3.9.7'
            };
        }
        
        return {
            output: `python: can't open file '${filename}': [Errno 2] No such file or directory`,
            type: 'error'
        };
    }

    async directoryExists(path) {
        if (this.isNativeApp) {
            try {
                const metadata = await window.__TAURI__.fs.metadata(path);
                return metadata.isDir;
            } catch {
                return false;
            }
        } else {
            // Simulación para modo web
            const validPaths = [
                '/home/user',
                '/home/user/projects',
                '/home/user/documents',
                '/usr/local/bin',
                '/usr/bin',
                '/bin',
                '/'
            ];
            return validPaths.includes(path);
        }
    }

    async listDirectory(path) {
        if (this.isNativeApp) {
            try {
                const entries = await window.__TAURI__.fs.readDir(path);
                return entries.map(entry => entry.name);
            } catch {
                return ['Permission denied'];
            }
        } else {
            // Simulación para modo web
            const directories = {
                '/home/user': ['projects', 'documents', 'downloads'],
                '/home/user/projects': ['my-web-app', 'api-server', 'mobile-app'],
                '/home/user/documents': ['readme.txt', 'notes.md'],
                '/': ['home', 'usr', 'var', 'etc', 'bin']
            };
            return directories[path] || ['No such directory'];
        }
    }

    addOutput(terminalId, text, type = 'output') {
        const terminal = this.terminals.get(terminalId);
        if (!terminal) return;
        
        terminal.output.push({
            text: text,
            type: type,
            timestamp: Date.now()
        });
        
        // Limitar historial de salida
        if (terminal.output.length > 1000) {
            terminal.output = terminal.output.slice(-800);
        }
    }

    showPrompt(terminalId) {
        const terminal = this.terminals.get(terminalId);
        if (!terminal) return;
        
        const prompt = this.getPrompt(terminal);
        this.addOutput(terminalId, prompt, 'prompt');
    }

    getPrompt(terminal) {
        const user = terminal.environment.get('USER') || 'user';
        const hostname = 'localhost';
        const currentDir = terminal.currentDirectory.replace(terminal.environment.get('HOME'), '~');
        return `${user}@${hostname}:${currentDir}$`;
    }

    updateTerminalDisplay() {
        // Esta función sería llamada por la UI para actualizar la visualización
        if (this.browser.developmentEnvironment) {
            this.browser.developmentEnvironment.updateTerminalDisplay();
        }
    }

    closeTerminal(terminalId) {
        if (this.terminals.size <= 1) {
            // No cerrar el último terminal
            return false;
        }
        
        const terminal = this.terminals.get(terminalId);
        if (!terminal) return false;
        
        // Terminar procesos activos
        terminal.processes.forEach(process => {
            if (process.kill) {
                process.kill();
            }
        });
        
        this.terminals.delete(terminalId);
        
        // Si era el terminal activo, cambiar a otro
        if (this.activeTerminalId === terminalId) {
            const remainingTerminals = Array.from(this.terminals.keys());
            if (remainingTerminals.length > 0) {
                this.switchToTerminal(remainingTerminals[0]);
            }
        }
        
        return true;
    }

    getTerminalOutput(terminalId) {
        const terminal = this.terminals.get(terminalId);
        return terminal ? terminal.output : [];
    }

    getActiveTerminal() {
        return this.terminals.get(this.activeTerminalId);
    }

    getAllTerminals() {
        return Array.from(this.terminals.values());
    }

    getStats() {
        return {
            totalTerminals: this.terminals.size,
            activeTerminalId: this.activeTerminalId,
            commandHistorySize: this.commandHistory.length,
            currentDirectory: this.currentDirectory,
            isNativeApp: this.isNativeApp
        };
    }
}

// Export for global use
window.TerminalManager = TerminalManager;
