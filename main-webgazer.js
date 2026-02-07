/**
 * Main Application - WebGazer.js Integration
 * Uses WebGazer for eye tracking with self-calibration
 */

class App {
    constructor() {
        // DOM Elements
        this.canvas = document.getElementById('particleCanvas');
        this.toggleTrackingBtn = document.getElementById('toggleTracking');
        this.toggleGazeIndicatorBtn = document.getElementById('toggleGazeIndicator');
        this.gazeIndicator = document.getElementById('gazeIndicator');
        this.loadingOverlay = document.getElementById('loadingOverlay');
        this.calibrationHint = document.getElementById('calibrationHint');
        
        // State
        this.isTracking = false;
        this.showGazeIndicator = false;
        this.useMouseFallback = true;
        
        // Mouse position
        this.mouseX = window.innerWidth / 2;
        this.mouseY = window.innerHeight / 2;
        
        // Gaze position with smoothing
        this.gazeX = window.innerWidth / 2;
        this.gazeY = window.innerHeight / 2;
        this.targetGazeX = window.innerWidth / 2;
        this.targetGazeY = window.innerHeight / 2;
        this.smoothingFactor = 0.15;
        
        // Initialize particle system
        this.particleSystem = new ParticleSystem(this.canvas);
        
        // Setup
        this._setupEventListeners();
        
        // Start animation loop
        this._animate();
        
        console.log('[App] Initialized. Click "아이트래킹 시작" to begin.');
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
        
        // Tracking toggle
        this.toggleTrackingBtn.addEventListener('click', () => this._toggleTracking());
        
        // Gaze indicator toggle
        this.toggleGazeIndicatorBtn.addEventListener('click', () => this._toggleGazeIndicator());
    }
    
    async _toggleTracking() {
        if (!this.isTracking) {
            await this._startTracking();
        } else {
            this._stopTracking();
        }
    }
    
    async _startTracking() {
        try {
            // Show loading overlay
            this.loadingOverlay.classList.add('active');
            
            console.log('[App] Starting WebGazer...');
            
            // Configure WebGazer
            webgazer.setRegression('ridge')
                .setGazeListener((data, elapsedTime) => {
                    if (data == null) return;
                    
                    // Update target gaze position
                    this.targetGazeX = data.x;
                    this.targetGazeY = data.y;
                });
            
            // Start WebGazer
            await webgazer.begin();
            
            // Configure display options - hide default gaze dot
            webgazer.showVideoPreview(true)
                .showPredictionPoints(false)
                .showFaceOverlay(false)
                .showFaceFeedbackBox(false);
            
            // Hide loading overlay
            this.loadingOverlay.classList.remove('active');
            
            // Update state
            this.isTracking = true;
            this.useMouseFallback = false;
            this.toggleTrackingBtn.classList.add('active');
            this.toggleTrackingBtn.querySelector('span').textContent = '아이트래킹 중지';
            
            // Show gaze indicator
            this.showGazeIndicator = true;
            this.gazeIndicator.classList.add('active');
            this.toggleGazeIndicatorBtn.classList.add('active');
            
            // Update calibration hint
            this.calibrationHint.textContent = '화면 여러 곳을 클릭하여 정확도를 높이세요';
            
            console.log('[App] WebGazer started successfully');
            
        } catch (error) {
            console.error('[App] Failed to start WebGazer:', error);
            this.loadingOverlay.classList.remove('active');
            alert('웹캠 접근에 실패했습니다. 카메라 권한을 확인해주세요.');
        }
    }
    
    _stopTracking() {
        webgazer.end();
        
        this.isTracking = false;
        this.useMouseFallback = true;
        this.toggleTrackingBtn.classList.remove('active');
        this.toggleTrackingBtn.querySelector('span').textContent = '아이트래킹 시작';
        
        // Hide gaze indicator
        this.showGazeIndicator = false;
        this.gazeIndicator.classList.remove('active');
        this.toggleGazeIndicatorBtn.classList.remove('active');
        
        // Reset calibration hint
        this.calibrationHint.textContent = '화면을 클릭하면 캘리브레이션이 됩니다';
        
        console.log('[App] WebGazer stopped');
    }
    
    _toggleGazeIndicator() {
        this.showGazeIndicator = !this.showGazeIndicator;
        
        if (this.showGazeIndicator) {
            this.gazeIndicator.classList.add('active');
            this.toggleGazeIndicatorBtn.classList.add('active');
        } else {
            this.gazeIndicator.classList.remove('active');
            this.toggleGazeIndicatorBtn.classList.remove('active');
        }
    }
    
    _animate() {
        // Determine repel point
        let repelX, repelY;
        
        if (this.useMouseFallback) {
            repelX = this.mouseX;
            repelY = this.mouseY;
        } else {
            // Apply smoothing to gaze position
            this.gazeX += (this.targetGazeX - this.gazeX) * this.smoothingFactor;
            this.gazeY += (this.targetGazeY - this.gazeY) * this.smoothingFactor;
            
            repelX = this.gazeX;
            repelY = this.gazeY;
            
            // Update gaze indicator position
            if (this.showGazeIndicator) {
                this.gazeIndicator.style.left = this.gazeX + 'px';
                this.gazeIndicator.style.top = this.gazeY + 'px';
            }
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
