/**
 * Main Application - Integrates Particle System with Eye Tracker
 */

class App {
    constructor() {
        // DOM Elements
        this.canvas = document.getElementById('particleCanvas');
        this.cameraPip = document.getElementById('cameraPip');
        this.webcam = document.getElementById('webcam');
        this.faceCanvas = document.getElementById('faceCanvas');
        this.cameraStatus = document.getElementById('cameraStatus');
        this.statusText = this.cameraStatus.querySelector('.status-text');
        this.toggleCameraBtn = document.getElementById('toggleCamera');
        this.toggleTrackingBtn = document.getElementById('toggleTracking');
        this.gazeIndicator = document.getElementById('gazeIndicator');
        
        // State
        this.isCameraOn = false;
        this.isTracking = false;
        this.useMouseFallback = true;
        
        // Mouse position
        this.mouseX = window.innerWidth / 2;
        this.mouseY = window.innerHeight / 2;
        
        // Gaze position
        this.gazeX = window.innerWidth / 2;
        this.gazeY = window.innerHeight / 2;
        
        // Initialize systems
        this.particleSystem = new ParticleSystem(this.canvas);
        this.eyeTracker = new EyeTracker();
        
        // Setup
        this._setupEventListeners();
        this._setupEyeTracker();
        
        // Start animation loop
        this._animate();
    }
    
    _setupEventListeners() {
        // Mouse move for fallback
        document.addEventListener('mousemove', (e) => {
            this.mouseX = e.clientX;
            this.mouseY = e.clientY;
        });
        
        // Touch support
        document.addEventListener('touchmove', (e) => {
            if (e.touches.length > 0) {
                this.mouseX = e.touches[0].clientX;
                this.mouseY = e.touches[0].clientY;
            }
        });
        
        // Camera toggle
        this.toggleCameraBtn.addEventListener('click', () => this._toggleCamera());
        
        // Tracking toggle
        this.toggleTrackingBtn.addEventListener('click', () => this._toggleTracking());
    }
    
    _setupEyeTracker() {
        // Status callback
        this.eyeTracker.onStatusChange = (status, message) => {
            this.statusText.textContent = message;
            
            if (status === 'tracking') {
                this.cameraPip.classList.add('tracking');
            } else {
                this.cameraPip.classList.remove('tracking');
            }
        };
        
        // Gaze update callback
        this.eyeTracker.onGazeUpdate = (x, y) => {
            this.gazeX = x;
            this.gazeY = y;
            
            // Update gaze indicator
            this.gazeIndicator.style.left = x + 'px';
            this.gazeIndicator.style.top = y + 'px';
        };
    }
    
    async _toggleCamera() {
        if (!this.isCameraOn) {
            // Initialize model if needed
            if (!this.eyeTracker.isModelLoaded) {
                await this.eyeTracker.init(this.webcam, this.faceCanvas);
            }
            
            // Start camera
            const success = await this.eyeTracker.startCamera();
            if (success) {
                this.isCameraOn = true;
                this.cameraPip.classList.add('active');
                this.toggleCameraBtn.classList.add('active');
                this.toggleCameraBtn.querySelector('span').textContent = '카메라 중지';
                this.toggleTrackingBtn.disabled = false;
            }
        } else {
            // Stop camera
            this.eyeTracker.stopCamera();
            this.isCameraOn = false;
            this.isTracking = false;
            this.cameraPip.classList.remove('active');
            this.toggleCameraBtn.classList.remove('active');
            this.toggleCameraBtn.querySelector('span').textContent = '카메라 시작';
            this.toggleTrackingBtn.disabled = true;
            this.toggleTrackingBtn.classList.remove('active');
            this.toggleTrackingBtn.querySelector('span').textContent = '트래킹 시작';
            this.gazeIndicator.classList.remove('active');
            this.useMouseFallback = true;
        }
    }
    
    _toggleTracking() {
        if (!this.isTracking) {
            // Start tracking
            const success = this.eyeTracker.startTracking();
            if (success) {
                this.isTracking = true;
                this.useMouseFallback = false;
                this.toggleTrackingBtn.classList.add('active');
                this.toggleTrackingBtn.querySelector('span').textContent = '트래킹 중지';
                this.gazeIndicator.classList.add('active');
            }
        } else {
            // Stop tracking
            this.eyeTracker.stopTracking();
            this.isTracking = false;
            this.useMouseFallback = true;
            this.toggleTrackingBtn.classList.remove('active');
            this.toggleTrackingBtn.querySelector('span').textContent = '트래킹 시작';
            this.gazeIndicator.classList.remove('active');
        }
    }
    
    _animate() {
        // Determine repel point
        let repelX, repelY;
        
        if (this.useMouseFallback) {
            repelX = this.mouseX;
            repelY = this.mouseY;
        } else {
            repelX = this.gazeX;
            repelY = this.gazeY;
        }
        
        // Update particle system
        this.particleSystem.setRepelPoint(repelX, repelY);
        this.particleSystem.render();
        
        // Continue animation
        requestAnimationFrame(() => this._animate());
    }
}

// Start application when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
