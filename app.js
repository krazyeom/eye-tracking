/**
 * Eye Tracking Particles App
 * 
 * Flow:
 * 1. Start Camera - Initialize WebGazer and camera
 * 2. Calibration - Show 9 points for user to look at and click
 * 3. Tracking - Use calibrated gaze data to control particles
 */

class App {
    constructor() {
        // DOM Elements
        this.canvas = document.getElementById('particleCanvas');
        this.startBtn = document.getElementById('startBtn');
        this.calibrateBtn = document.getElementById('calibrateBtn');
        this.trackingBtn = document.getElementById('trackingBtn');
        this.gazeIndicator = document.getElementById('gazeIndicator');
        this.loadingOverlay = document.getElementById('loadingOverlay');
        this.loadingText = document.getElementById('loadingText');
        this.calibrationOverlay = document.getElementById('calibrationOverlay');
        this.calibrationPoints = document.getElementById('calibrationPoints');
        this.calibrationProgress = document.getElementById('calibrationProgress');
        this.statusHint = document.getElementById('statusHint');
        
        // State
        this.isCameraOn = false;
        this.isCalibrated = false;
        this.isTracking = false;
        this.useMouseFallback = true;
        this.calibrationCount = 0;
        this.totalCalibrationPoints = 9;
        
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
        
        console.log('[App] Initialized');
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
        
        // Button events
        this.startBtn.addEventListener('click', () => this._startCamera());
        this.calibrateBtn.addEventListener('click', () => this._startCalibration());
        this.trackingBtn.addEventListener('click', () => this._toggleTracking());
    }
    
    async _startCamera() {
        if (this.isCameraOn) {
            this._stopCamera();
            return;
        }
        
        try {
            // Show loading
            this.loadingOverlay.classList.add('active');
            this.loadingText.textContent = '웹캠 초기화 중...';
            
            console.log('[App] Starting WebGazer...');
            
            // Configure WebGazer
            webgazer.setRegression('ridge')
                .setGazeListener((data, elapsedTime) => {
                    if (data == null) return;
                    this.targetGazeX = data.x;
                    this.targetGazeY = data.y;
                });
            
            // Start WebGazer (this requests camera permission)
            await webgazer.begin();
            
            // Configure display
            webgazer.showVideoPreview(true)
                .showPredictionPoints(false)
                .showFaceOverlay(false)
                .showFaceFeedbackBox(false);
            
            // Hide loading
            this.loadingOverlay.classList.remove('active');
            
            // Update state
            this.isCameraOn = true;
            this.startBtn.classList.add('active');
            this.startBtn.querySelector('span').textContent = '카메라 중지';
            this.calibrateBtn.disabled = false;
            this.statusHint.textContent = '캘리브레이션을 진행하세요';
            
            console.log('[App] Camera started');
            
        } catch (error) {
            console.error('[App] Camera start failed:', error);
            this.loadingOverlay.classList.remove('active');
            alert('웹캠 접근에 실패했습니다. 카메라 권한을 확인해주세요.');
        }
    }
    
    _stopCamera() {
        webgazer.end();
        
        this.isCameraOn = false;
        this.isCalibrated = false;
        this.isTracking = false;
        this.useMouseFallback = true;
        
        this.startBtn.classList.remove('active');
        this.startBtn.querySelector('span').textContent = '카메라 시작';
        this.calibrateBtn.disabled = true;
        this.calibrateBtn.classList.remove('success');
        this.trackingBtn.disabled = true;
        this.trackingBtn.classList.remove('active');
        this.trackingBtn.querySelector('span').textContent = '트래킹 시작';
        this.gazeIndicator.classList.remove('active');
        this.statusHint.textContent = '아이트래킹을 시작하려면 버튼을 클릭하세요';
        
        console.log('[App] Camera stopped');
    }
    
    _startCalibration() {
        this.calibrationCount = 0;
        this.calibrationProgress.textContent = `0 / ${this.totalCalibrationPoints}`;
        
        // Clear existing points
        this.calibrationPoints.innerHTML = '';
        
        // Create 9 calibration points (3x3 grid)
        const positions = [
            { x: 10, y: 10 },   // top-left
            { x: 50, y: 10 },   // top-center
            { x: 90, y: 10 },   // top-right
            { x: 10, y: 50 },   // middle-left
            { x: 50, y: 50 },   // center
            { x: 90, y: 50 },   // middle-right
            { x: 10, y: 90 },   // bottom-left
            { x: 50, y: 90 },   // bottom-center
            { x: 90, y: 90 },   // bottom-right
        ];
        
        positions.forEach((pos, index) => {
            const point = document.createElement('div');
            point.className = 'calibration-point';
            if (index === 0) point.classList.add('pulse');
            point.style.left = pos.x + '%';
            point.style.top = pos.y + '%';
            point.dataset.index = index;
            
            point.addEventListener('click', (e) => this._onCalibrationPointClick(e, index));
            
            this.calibrationPoints.appendChild(point);
        });
        
        // Show calibration overlay
        this.calibrationOverlay.classList.add('active');
        
        console.log('[App] Calibration started');
    }
    
    _onCalibrationPointClick(e, index) {
        const point = e.target;
        
        // Mark as clicked
        point.classList.remove('pulse');
        point.classList.add('clicked');
        
        // Record data point for WebGazer
        webgazer.recordScreenPosition(e.clientX, e.clientY);
        
        // Update count
        this.calibrationCount++;
        this.calibrationProgress.textContent = `${this.calibrationCount} / ${this.totalCalibrationPoints}`;
        
        // Highlight next point
        const nextPoint = this.calibrationPoints.querySelector(`[data-index="${index + 1}"]`);
        if (nextPoint) {
            nextPoint.classList.add('pulse');
        }
        
        console.log(`[App] Calibration point ${this.calibrationCount}/${this.totalCalibrationPoints}`);
        
        // Check if calibration is complete
        if (this.calibrationCount >= this.totalCalibrationPoints) {
            setTimeout(() => this._completeCalibration(), 500);
        }
    }
    
    _completeCalibration() {
        // Hide calibration overlay
        this.calibrationOverlay.classList.remove('active');
        
        // Update state
        this.isCalibrated = true;
        this.calibrateBtn.classList.add('success');
        this.calibrateBtn.querySelector('span').textContent = '재캘리브레이션';
        this.trackingBtn.disabled = false;
        this.statusHint.textContent = '캘리브레이션 완료! 트래킹을 시작하세요';
        
        console.log('[App] Calibration completed');
    }
    
    _toggleTracking() {
        if (!this.isTracking) {
            this._startTracking();
        } else {
            this._stopTracking();
        }
    }
    
    _startTracking() {
        this.isTracking = true;
        this.useMouseFallback = false;
        
        this.trackingBtn.classList.add('active');
        this.trackingBtn.querySelector('span').textContent = '트래킹 중지';
        this.gazeIndicator.classList.add('active');
        this.statusHint.textContent = '시선으로 파티클을 제어하세요! 👁️';
        
        console.log('[App] Tracking started');
    }
    
    _stopTracking() {
        this.isTracking = false;
        this.useMouseFallback = true;
        
        this.trackingBtn.classList.remove('active');
        this.trackingBtn.querySelector('span').textContent = '트래킹 시작';
        this.gazeIndicator.classList.remove('active');
        this.statusHint.textContent = '트래킹이 중지되었습니다';
        
        console.log('[App] Tracking stopped');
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
            
            // Clamp values to screen
            this.gazeX = Math.max(0, Math.min(window.innerWidth, this.gazeX));
            this.gazeY = Math.max(0, Math.min(window.innerHeight, this.gazeY));
            
            repelX = this.gazeX;
            repelY = this.gazeY;
            
            // Update gaze indicator
            this.gazeIndicator.style.left = this.gazeX + 'px';
            this.gazeIndicator.style.top = this.gazeY + 'px';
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
