class MultimediaManager {
    constructor(browser) {
        this.browser = browser;
        this.mediaDevices = new Map();
        this.activeStreams = new Map();
        this.notifications = new Map();
        this.geolocationWatchers = new Map();
        this.mediaRecorders = new Map();
        this.audioContext = null;
        this.videoPlayers = new Map();
        this.webRTCConnections = new Map();
        
        this.init();
    }

    async init() {
        await this.setupMediaDevices();
        this.setupNotifications();
        this.setupGeolocation();
        this.setupWebRTC();
        this.setupMediaControls();
        this.setupEventListeners();
        
        console.log('🎬 Multimedia Manager inicializado');
    }

    async setupMediaDevices() {
        try {
            if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
                const devices = await navigator.mediaDevices.enumerateDevices();
                
                devices.forEach(device => {
                    this.mediaDevices.set(device.deviceId, {
                        id: device.deviceId,
                        kind: device.kind,
                        label: device.label || `${device.kind} ${device.deviceId.slice(0, 8)}`,
                        groupId: device.groupId
                    });
                });
                
                console.log(`🎥 Detectados ${devices.length} dispositivos multimedia`);
            }
        } catch (error) {
            console.error('Error enumerando dispositivos multimedia:', error);
        }
    }

    setupNotifications() {
        // Solicitar permisos de notificación
        if ('Notification' in window) {
            if (Notification.permission === 'default') {
                Notification.requestPermission().then(permission => {
                    console.log(`🔔 Permisos de notificación: ${permission}`);
                });
            }
        }

        // Configurar Service Worker para notificaciones push
        if ('serviceWorker' in navigator && 'PushManager' in window) {
            this.setupPushNotifications();
        }
    }

    async setupPushNotifications() {
        try {
            const registration = await navigator.serviceWorker.register('/sw.js');
            console.log('📱 Service Worker registrado para push notifications');
            
            // Configurar push subscription
            const subscription = await registration.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: this.urlBase64ToUint8Array('YOUR_VAPID_PUBLIC_KEY')
            });
            
            console.log('📨 Push subscription configurada');
        } catch (error) {
            console.error('Error configurando push notifications:', error);
        }
    }

    setupGeolocation() {
        if ('geolocation' in navigator) {
            console.log('🌍 Geolocalización disponible');
        } else {
            console.warn('⚠️ Geolocalización no disponible');
        }
    }

    setupWebRTC() {
        // Configurar WebRTC para videollamadas y compartir pantalla
        this.rtcConfiguration = {
            iceServers: [
                { urls: 'stun:stun.l.google.com:19302' },
                { urls: 'stun:stun1.l.google.com:19302' }
            ]
        };
        
        console.log('📞 WebRTC configurado');
    }

    setupMediaControls() {
        // Configurar controles de media globales
        if ('mediaSession' in navigator) {
            navigator.mediaSession.setActionHandler('play', () => {
                this.handleGlobalMediaAction('play');
            });
            
            navigator.mediaSession.setActionHandler('pause', () => {
                this.handleGlobalMediaAction('pause');
            });
            
            navigator.mediaSession.setActionHandler('previoustrack', () => {
                this.handleGlobalMediaAction('previous');
            });
            
            navigator.mediaSession.setActionHandler('nexttrack', () => {
                this.handleGlobalMediaAction('next');
            });
        }
    }

    setupEventListeners() {
        // Escuchar eventos multimedia
        document.addEventListener('multimedia-request', (e) => {
            this.handleMultimediaRequest(e.detail);
        });

        // Interceptar elementos multimedia en páginas
        document.addEventListener('DOMContentLoaded', () => {
            this.enhanceMediaElements();
        });
    }

    async requestCameraAccess(constraints = { video: true, audio: false }) {
        try {
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            const streamId = this.generateStreamId();
            
            this.activeStreams.set(streamId, {
                id: streamId,
                stream,
                type: 'camera',
                constraints,
                created: Date.now()
            });
            
            this.browser.updateStatus('📹 Acceso a cámara concedido');
            return { streamId, stream };
        } catch (error) {
            console.error('Error accediendo a la cámara:', error);
            this.browser.updateStatus('❌ Error accediendo a la cámara');
            throw error;
        }
    }

    async requestMicrophoneAccess(constraints = { audio: true, video: false }) {
        try {
            const stream = await navigator.mediaDevices.getUserMedia(constraints);
            const streamId = this.generateStreamId();
            
            this.activeStreams.set(streamId, {
                id: streamId,
                stream,
                type: 'microphone',
                constraints,
                created: Date.now()
            });
            
            this.browser.updateStatus('🎤 Acceso a micrófono concedido');
            return { streamId, stream };
        } catch (error) {
            console.error('Error accediendo al micrófono:', error);
            this.browser.updateStatus('❌ Error accediendo al micrófono');
            throw error;
        }
    }

    async requestScreenShare() {
        try {
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: true,
                audio: true
            });
            
            const streamId = this.generateStreamId();
            
            this.activeStreams.set(streamId, {
                id: streamId,
                stream,
                type: 'screen',
                created: Date.now()
            });
            
            // Detectar cuando el usuario deja de compartir
            stream.getVideoTracks()[0].addEventListener('ended', () => {
                this.stopStream(streamId);
                this.browser.updateStatus('🖥️ Compartir pantalla detenido');
            });
            
            this.browser.updateStatus('🖥️ Compartiendo pantalla');
            return { streamId, stream };
        } catch (error) {
            console.error('Error compartiendo pantalla:', error);
            this.browser.updateStatus('❌ Error compartiendo pantalla');
            throw error;
        }
    }

    stopStream(streamId) {
        const streamData = this.activeStreams.get(streamId);
        if (streamData) {
            streamData.stream.getTracks().forEach(track => {
                track.stop();
            });
            this.activeStreams.delete(streamId);
            
            console.log(`🛑 Stream ${streamId} detenido`);
        }
    }

    async startRecording(streamId, options = {}) {
        const streamData = this.activeStreams.get(streamId);
        if (!streamData) {
            throw new Error('Stream no encontrado');
        }

        try {
            const mediaRecorder = new MediaRecorder(streamData.stream, {
                mimeType: options.mimeType || 'video/webm;codecs=vp9',
                videoBitsPerSecond: options.videoBitrate || 2500000,
                audioBitsPerSecond: options.audioBitrate || 128000
            });

            const recordingId = this.generateRecordingId();
            const chunks = [];

            mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    chunks.push(event.data);
                }
            };

            mediaRecorder.onstop = () => {
                const blob = new Blob(chunks, { type: mediaRecorder.mimeType });
                this.saveRecording(recordingId, blob);
            };

            mediaRecorder.start(1000); // Capturar cada segundo

            this.mediaRecorders.set(recordingId, {
                id: recordingId,
                recorder: mediaRecorder,
                streamId,
                chunks,
                started: Date.now()
            });

            this.browser.updateStatus('🔴 Grabación iniciada');
            return recordingId;
        } catch (error) {
            console.error('Error iniciando grabación:', error);
            throw error;
        }
    }

    stopRecording(recordingId) {
        const recording = this.mediaRecorders.get(recordingId);
        if (recording) {
            recording.recorder.stop();
            this.mediaRecorders.delete(recordingId);
            this.browser.updateStatus('⏹️ Grabación detenida');
        }
    }

    saveRecording(recordingId, blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `recording-${new Date().toISOString().slice(0, 19)}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        
        this.browser.updateStatus('💾 Grabación guardada');
    }

    async getCurrentPosition(options = {}) {
        return new Promise((resolve, reject) => {
            if (!navigator.geolocation) {
                reject(new Error('Geolocalización no disponible'));
                return;
            }

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const location = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                        accuracy: position.coords.accuracy,
                        altitude: position.coords.altitude,
                        altitudeAccuracy: position.coords.altitudeAccuracy,
                        heading: position.coords.heading,
                        speed: position.coords.speed,
                        timestamp: position.timestamp
                    };
                    
                    this.browser.updateStatus('📍 Ubicación obtenida');
                    resolve(location);
                },
                (error) => {
                    console.error('Error obteniendo ubicación:', error);
                    this.browser.updateStatus('❌ Error obteniendo ubicación');
                    reject(error);
                },
                {
                    enableHighAccuracy: options.highAccuracy || false,
                    timeout: options.timeout || 10000,
                    maximumAge: options.maxAge || 300000
                }
            );
        });
    }

    watchPosition(callback, options = {}) {
        if (!navigator.geolocation) {
            throw new Error('Geolocalización no disponible');
        }

        const watchId = navigator.geolocation.watchPosition(
            (position) => {
                const location = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    accuracy: position.coords.accuracy,
                    timestamp: position.timestamp
                };
                callback(location);
            },
            (error) => {
                console.error('Error en watch position:', error);
            },
            {
                enableHighAccuracy: options.highAccuracy || false,
                timeout: options.timeout || 10000,
                maximumAge: options.maxAge || 300000
            }
        );

        this.geolocationWatchers.set(watchId, {
            id: watchId,
            callback,
            options,
            started: Date.now()
        });

        return watchId;
    }

    clearWatch(watchId) {
        navigator.geolocation.clearWatch(watchId);
        this.geolocationWatchers.delete(watchId);
    }

    async showNotification(title, options = {}) {
        if (Notification.permission !== 'granted') {
            const permission = await Notification.requestPermission();
            if (permission !== 'granted') {
                throw new Error('Permisos de notificación denegados');
            }
        }

        const notification = new Notification(title, {
            body: options.body || '',
            icon: options.icon || '/favicon.ico',
            badge: options.badge || '/favicon.ico',
            image: options.image,
            tag: options.tag || 'default',
            data: options.data,
            requireInteraction: options.requireInteraction || false,
            silent: options.silent || false,
            timestamp: Date.now(),
            ...options
        });

        const notificationId = this.generateNotificationId();
        
        notification.onclick = (event) => {
            if (options.onClick) {
                options.onClick(event);
            }
            notification.close();
        };

        notification.onclose = () => {
            this.notifications.delete(notificationId);
        };

        this.notifications.set(notificationId, {
            id: notificationId,
            notification,
            title,
            options,
            created: Date.now()
        });

        return notificationId;
    }

    async createWebRTCConnection(remoteId) {
        const connection = new RTCPeerConnection(this.rtcConfiguration);
        const connectionId = this.generateConnectionId();

        connection.onicecandidate = (event) => {
            if (event.candidate) {
                this.sendSignalingMessage(remoteId, {
                    type: 'ice-candidate',
                    candidate: event.candidate
                });
            }
        };

        connection.ontrack = (event) => {
            this.handleRemoteStream(connectionId, event.streams[0]);
        };

        this.webRTCConnections.set(connectionId, {
            id: connectionId,
            connection,
            remoteId,
            created: Date.now()
        });

        return connectionId;
    }

    async addStreamToConnection(connectionId, streamId) {
        const connectionData = this.webRTCConnections.get(connectionId);
        const streamData = this.activeStreams.get(streamId);

        if (connectionData && streamData) {
            streamData.stream.getTracks().forEach(track => {
                connectionData.connection.addTrack(track, streamData.stream);
            });
        }
    }

    enhanceMediaElements() {
        // Mejorar elementos de video y audio existentes
        const mediaElements = document.querySelectorAll('video, audio');
        
        mediaElements.forEach(element => {
            this.enhanceMediaElement(element);
        });
    }

    enhanceMediaElement(element) {
        const elementId = this.generateElementId();
        
        // Agregar controles personalizados
        if (!element.hasAttribute('data-enhanced')) {
            element.setAttribute('data-enhanced', elementId);
            
            // Agregar eventos de media session
            element.addEventListener('play', () => {
                this.updateMediaSession(element);
            });
            
            element.addEventListener('pause', () => {
                this.updateMediaSession(element);
            });
            
            // Agregar controles de velocidad
            this.addSpeedControls(element);
            
            // Agregar controles de volumen
            this.addVolumeControls(element);
            
            // Agregar controles de pantalla completa
            this.addFullscreenControls(element);
        }
    }

    addSpeedControls(element) {
        const speedControl = document.createElement('div');
        speedControl.className = 'speed-control';
        speedControl.innerHTML = `
            <select onchange="this.parentElement.previousElementSibling.playbackRate = this.value">
                <option value="0.5">0.5x</option>
                <option value="0.75">0.75x</option>
                <option value="1" selected>1x</option>
                <option value="1.25">1.25x</option>
                <option value="1.5">1.5x</option>
                <option value="2">2x</option>
            </select>
        `;
        
        element.parentNode.insertBefore(speedControl, element.nextSibling);
    }

    addVolumeControls(element) {
        const volumeControl = document.createElement('div');
        volumeControl.className = 'volume-control';
        volumeControl.innerHTML = `
            <input type="range" min="0" max="1" step="0.1" value="${element.volume}" 
                   onchange="this.parentElement.previousElementSibling.volume = this.value">
        `;
        
        element.parentNode.insertBefore(volumeControl, element.nextSibling);
    }

    addFullscreenControls(element) {
        if (element.tagName === 'VIDEO') {
            const fullscreenBtn = document.createElement('button');
            fullscreenBtn.textContent = '⛶';
            fullscreenBtn.className = 'fullscreen-btn';
            fullscreenBtn.onclick = () => {
                if (element.requestFullscreen) {
                    element.requestFullscreen();
                }
            };
            
            element.parentNode.insertBefore(fullscreenBtn, element.nextSibling);
        }
    }

    updateMediaSession(element) {
        if ('mediaSession' in navigator) {
            navigator.mediaSession.metadata = new MediaMetadata({
                title: element.title || 'Media Player',
                artist: element.dataset.artist || 'Unknown',
                album: element.dataset.album || 'Unknown',
                artwork: [
                    { src: element.poster || '/favicon.ico', sizes: '96x96', type: 'image/png' }
                ]
            });
        }
    }

    handleGlobalMediaAction(action) {
        const activeMedia = document.querySelector('video:not([paused]), audio:not([paused])');
        
        if (activeMedia) {
            switch (action) {
                case 'play':
                    activeMedia.play();
                    break;
                case 'pause':
                    activeMedia.pause();
                    break;
                case 'previous':
                    activeMedia.currentTime = Math.max(0, activeMedia.currentTime - 10);
                    break;
                case 'next':
                    activeMedia.currentTime = Math.min(activeMedia.duration, activeMedia.currentTime + 10);
                    break;
            }
        }
    }

    async initAudioContext() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        
        if (this.audioContext.state === 'suspended') {
            await this.audioContext.resume();
        }
        
        return this.audioContext;
    }

    async analyzeAudio(streamId) {
        const streamData = this.activeStreams.get(streamId);
        if (!streamData) return null;

        const audioContext = await this.initAudioContext();
        const source = audioContext.createMediaStreamSource(streamData.stream);
        const analyzer = audioContext.createAnalyser();
        
        analyzer.fftSize = 256;
        source.connect(analyzer);
        
        const bufferLength = analyzer.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        
        return {
            analyzer,
            dataArray,
            bufferLength,
            getFrequencyData: () => {
                analyzer.getByteFrequencyData(dataArray);
                return dataArray;
            }
        };
    }

    openMultimediaCenter() {
        const centerPage = this.generateMultimediaCenterPage();
        this.browser.createNewTab('data:text/html,' + encodeURIComponent(centerPage));
    }

    generateMultimediaCenterPage() {
        const devices = Array.from(this.mediaDevices.values());
        const streams = Array.from(this.activeStreams.values());
        const notifications = Array.from(this.notifications.values());

        return `
            <!DOCTYPE html>
            <html>
            <head>
                <title>Centro Multimedia</title>
                <style>
                    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background: #1a1a1a; color: #fff; }
                    .multimedia-header { text-align: center; margin-bottom: 40px; }
                    .multimedia-sections { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; }
                    .multimedia-section { background: #2d2d2d; border-radius: 8px; padding: 20px; border: 1px solid #555; }
                    .section-title { font-size: 18px; font-weight: 500; margin-bottom: 16px; color: #fff; }
                    .device-item, .stream-item, .notification-item { display: flex; justify-content: space-between; align-items: center; padding: 12px; background: #3d3d3d; border-radius: 6px; margin-bottom: 8px; }
                    .device-info, .stream-info, .notification-info { flex: 1; }
                    .device-name, .stream-type, .notification-title { font-weight: 500; color: #fff; }
                    .device-type, .stream-id, .notification-body { font-size: 12px; color: #ccc; }
                    .btn { padding: 6px 12px; border: none; border-radius: 4px; cursor: pointer; font-size: 12px; }
                    .btn-primary { background: #007acc; color: white; }
                    .btn-danger { background: #ff6b6b; color: white; }
                    .btn-success { background: #51cf66; color: white; }
                    .controls-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; margin-top: 16px; }
                    .control-card { background: #3d3d3d; padding: 16px; border-radius: 6px; text-align: center; }
                    .control-icon { font-size: 32px; margin-bottom: 8px; }
                    .control-title { font-size: 14px; font-weight: 500; margin-bottom: 8px; }
                </style>
            </head>
            <body>
                <div class="multimedia-header">
                    <h1>🎬 Centro Multimedia</h1>
                    <p>Gestión completa de dispositivos multimedia y comunicaciones</p>
                </div>
                
                <div class="multimedia-sections">
                    <div class="multimedia-section">
                        <div class="section-title">🎥 Dispositivos Multimedia</div>
                        ${devices.map(device => `
                            <div class="device-item">
                                <div class="device-info">
                                    <div class="device-name">${device.label}</div>
                                    <div class="device-type">${device.kind}</div>
                                </div>
                                <button class="btn btn-primary" onclick="useDevice('${device.id}')">Usar</button>
                            </div>
                        `).join('')}
                        ${devices.length === 0 ? '<p style="color: #ccc; text-align: center;">No hay dispositivos disponibles</p>' : ''}
                    </div>
                    
                    <div class="multimedia-section">
                        <div class="section-title">📡 Streams Activos</div>
                        ${streams.map(stream => `
                            <div class="stream-item">
                                <div class="stream-info">
                                    <div class="stream-type">${stream.type.toUpperCase()}</div>
                                    <div class="stream-id">${stream.id}</div>
                                </div>
                                <button class="btn btn-danger" onclick="stopStream('${stream.id}')">Detener</button>
                            </div>
                        `).join('')}
                        ${streams.length === 0 ? '<p style="color: #ccc; text-align: center;">No hay streams activos</p>' : ''}
                    </div>
                    
                    <div class="multimedia-section">
                        <div class="section-title">🔔 Notificaciones</div>
                        ${notifications.slice(0, 5).map(notif => `
                            <div class="notification-item">
                                <div class="notification-info">
                                    <div class="notification-title">${notif.title}</div>
                                    <div class="notification-body">${notif.options.body || ''}</div>
                                </div>
                                <button class="btn btn-danger" onclick="closeNotification('${notif.id}')">×</button>
                            </div>
                        `).join('')}
                        ${notifications.length === 0 ? '<p style="color: #ccc; text-align: center;">No hay notificaciones</p>' : ''}
                    </div>
                </div>
                
                <div class="multimedia-section" style="margin-top: 20px;">
                    <div class="section-title">🎛️ Controles Rápidos</div>
                    <div class="controls-grid">
                        <div class="control-card" onclick="requestCamera()">
                            <div class="control-icon">📹</div>
                            <div class="control-title">Cámara</div>
                            <button class="btn btn-primary">Activar</button>
                        </div>
                        <div class="control-card" onclick="requestMicrophone()">
                            <div class="control-icon">🎤</div>
                            <div class="control-title">Micrófono</div>
                            <button class="btn btn-primary">Activar</button>
                        </div>
                        <div class="control-card" onclick="shareScreen()">
                            <div class="control-icon">🖥️</div>
                            <div class="control-title">Pantalla</div>
                            <button class="btn btn-primary">Compartir</button>
                        </div>
                        <div class="control-card" onclick="getLocation()">
                            <div class="control-icon">📍</div>
                            <div class="control-title">Ubicación</div>
                            <button class="btn btn-primary">Obtener</button>
                        </div>
                        <div class="control-card" onclick="testNotification()">
                            <div class="control-icon">🔔</div>
                            <div class="control-title">Notificación</div>
                            <button class="btn btn-primary">Probar</button>
                        </div>
                        <div class="control-card" onclick="startRecording()">
                            <div class="control-icon">🔴</div>
                            <div class="control-title">Grabar</div>
                            <button class="btn btn-danger">Iniciar</button>
                        </div>
                    </div>
                </div>
                
                <script>
                    const multimediaManager = window.parent?.nativeBrowser?.multimediaManager;
                    
                    async function requestCamera() {
                        if (multimediaManager) {
                            try {
                                await multimediaManager.requestCameraAccess();
                                setTimeout(() => location.reload(), 1000);
                            } catch (error) {
                                alert('Error accediendo a la cámara: ' + error.message);
                            }
                        }
                    }
                    
                    async function requestMicrophone() {
                        if (multimediaManager) {
                            try {
                                await multimediaManager.requestMicrophoneAccess();
                                setTimeout(() => location.reload(), 1000);
                            } catch (error) {
                                alert('Error accediendo al micrófono: ' + error.message);
                            }
                        }
                    }
                    
                    async function shareScreen() {
                        if (multimediaManager) {
                            try {
                                await multimediaManager.requestScreenShare();
                                setTimeout(() => location.reload(), 1000);
                            } catch (error) {
                                alert('Error compartiendo pantalla: ' + error.message);
                            }
                        }
                    }
                    
                    async function getLocation() {
                        if (multimediaManager) {
                            try {
                                const location = await multimediaManager.getCurrentPosition();
                                alert(\`Ubicación: \${location.latitude}, \${location.longitude}\`);
                            } catch (error) {
                                alert('Error obteniendo ubicación: ' + error.message);
                            }
                        }
                    }
                    
                    async function testNotification() {
                        if (multimediaManager) {
                            try {
                                await multimediaManager.showNotification('Notificación de Prueba', {
                                    body: 'Esta es una notificación de prueba del navegador',
                                    icon: '/favicon.ico'
                                });
                            } catch (error) {
                                alert('Error mostrando notificación: ' + error.message);
                            }
                        }
                    }
                    
                    function stopStream(streamId) {
                        if (multimediaManager) {
                            multimediaManager.stopStream(streamId);
                            setTimeout(() => location.reload(), 500);
                        }
                    }
                    
                    function closeNotification(notificationId) {
                        if (multimediaManager) {
                            const notification = multimediaManager.notifications.get(notificationId);
                            if (notification) {
                                notification.notification.close();
                            }
                            setTimeout(() => location.reload(), 500);
                        }
                    }
                </script>
            </body>
            </html>
        `;
    }

    // Métodos auxiliares
    generateStreamId() {
        return 'stream-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    }

    generateRecordingId() {
        return 'recording-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    }

    generateNotificationId() {
        return 'notification-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    }

    generateConnectionId() {
        return 'connection-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    }

    generateElementId() {
        return 'element-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    }

    urlBase64ToUint8Array(base64String) {
        const padding = '='.repeat((4 - base64String.length % 4) % 4);
        const base64 = (base64String + padding)
            .replace(/\-/g, '+')
            .replace(/_/g, '/');

        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);

        for (let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }
        return outputArray;
    }
}

// Exportar para uso global
window.MultimediaManager = MultimediaManager;
