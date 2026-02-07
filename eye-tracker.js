/**
 * Eye Tracker - TensorFlow.js Face Mesh Based
 * Uses MediaPipe Face Mesh to track iris position and map to screen coordinates
 */

class EyeTracker {
    constructor() {
        this.video = null;
        this.faceCanvas = null;
        this.faceCtx = null;
        this.model = null;
        this.isRunning = false;
        this.isModelLoaded = false;
        
        // Gaze position (normalized 0-1)
        this.gazeX = 0.5;
        this.gazeY = 0.5;
        
        // Smoothing
        this.smoothingFactor = 0.25;
        this.targetGazeX = 0.5;
        this.targetGazeY = 0.5;
        
        // Calibration (simple linear mapping)
        this.calibration = {
            xMin: 0.35,
            xMax: 0.65,
            yMin: 0.40,
            yMax: 0.60
        };
        
        // Callbacks
        this.onGazeUpdate = null;
        this.onStatusChange = null;
        
        // Face mesh key points for iris
        // Left eye iris center: 468
        // Right eye iris center: 473
        this.leftIrisCenter = 468;
        this.rightIrisCenter = 473;
        
        // Eye corners for relative position
        this.leftEyeInner = 133;
        this.leftEyeOuter = 33;
        this.rightEyeInner = 362;
        this.rightEyeOuter = 263;
    }
    
    async init(videoElement, canvasElement) {
        this.video = videoElement;
        this.faceCanvas = canvasElement;
        this.faceCtx = canvasElement.getContext('2d');
        
        try {
            this._updateStatus('loading', '모델 로딩중...');
            console.log('[EyeTracker] Starting model load...');
            
            // Wait for TensorFlow.js to be ready
            await tf.ready();
            console.log('[EyeTracker] TensorFlow.js ready');
            
            // Load Face Mesh model
            this.model = await faceLandmarksDetection.createDetector(
                faceLandmarksDetection.SupportedModels.MediaPipeFaceMesh,
                {
                    runtime: 'tfjs',
                    refineLandmarks: true, // Enable iris tracking
                    maxFaces: 1
                }
            );
            
            console.log('[EyeTracker] Face Mesh model loaded successfully');
            this.isModelLoaded = true;
            this._updateStatus('ready', '모델 준비됨');
            return true;
        } catch (error) {
            console.error('[EyeTracker] Failed to load face mesh model:', error);
            this._updateStatus('error', '모델 로드 실패');
            return false;
        }
    }
    
    async startCamera() {
        try {
            this._updateStatus('connecting', '카메라 연결중...');
            console.log('[EyeTracker] Requesting camera access...');
            
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    width: { ideal: 640 },
                    height: { ideal: 480 },
                    facingMode: 'user'
                },
                audio: false
            });
            
            console.log('[EyeTracker] Camera stream obtained');
            this.video.srcObject = stream;
            
            // Wait for video to be ready
            await new Promise((resolve) => {
                this.video.onloadedmetadata = () => {
                    console.log('[EyeTracker] Video metadata loaded');
                    resolve();
                };
            });
            
            // Play video
            await this.video.play();
            console.log('[EyeTracker] Video playing');
            
            // Set canvas size to match video
            this.faceCanvas.width = this.video.videoWidth;
            this.faceCanvas.height = this.video.videoHeight;
            console.log(`[EyeTracker] Canvas size: ${this.faceCanvas.width}x${this.faceCanvas.height}`);
            
            this._updateStatus('camera_on', '카메라 활성');
            return true;
        } catch (error) {
            console.error('[EyeTracker] Failed to start camera:', error);
            this._updateStatus('error', '카메라 접근 실패');
            return false;
        }
    }
    
    stopCamera() {
        if (this.video && this.video.srcObject) {
            const tracks = this.video.srcObject.getTracks();
            tracks.forEach(track => track.stop());
            this.video.srcObject = null;
        }
        this.isRunning = false;
        this._updateStatus('off', '카메라 비활성');
    }
    
    startTracking() {
        console.log('[EyeTracker] startTracking called');
        console.log('[EyeTracker] isModelLoaded:', this.isModelLoaded);
        console.log('[EyeTracker] video.srcObject:', this.video?.srcObject ? 'exists' : 'null');
        
        if (!this.isModelLoaded) {
            console.warn('[EyeTracker] Model not loaded');
            return false;
        }
        
        if (!this.video || !this.video.srcObject) {
            console.warn('[EyeTracker] Camera not started');
            return false;
        }
        
        this.isRunning = true;
        this._updateStatus('tracking', '트래킹 중');
        console.log('[EyeTracker] Starting tracking loop...');
        this._trackLoop();
        return true;
    }
    
    stopTracking() {
        this.isRunning = false;
        this._updateStatus('camera_on', '카메라 활성');
    }
    
    async _trackLoop() {
        if (!this.isRunning) return;
        
        try {
            const predictions = await this.model.estimateFaces(this.video);
            
            if (predictions.length > 0) {
                const face = predictions[0];
                console.log(`[EyeTracker] Face detected with ${face.keypoints.length} keypoints`);
                this._processLandmarks(face.keypoints);
            } else {
                // No face detected - log occasionally
                if (Math.random() < 0.05) {
                    console.log('[EyeTracker] No face detected');
                }
            }
        } catch (error) {
            console.error('[EyeTracker] Tracking error:', error);
        }
        
        // Continue loop
        requestAnimationFrame(() => this._trackLoop());
    }
    
    _processLandmarks(keypoints) {
        // Check if we have iris landmarks (requires refineLandmarks: true)
        if (keypoints.length < 478) {
            console.warn('[EyeTracker] Not enough keypoints for iris tracking:', keypoints.length);
            return;
        }
        
        // Get iris positions
        const leftIris = keypoints[this.leftIrisCenter];
        const rightIris = keypoints[this.rightIrisCenter];
        
        if (!leftIris || !rightIris) {
            console.warn('[EyeTracker] Iris landmarks not found');
            return;
        }
        
        // Get eye corners for relative position calculation
        const leftInner = keypoints[this.leftEyeInner];
        const leftOuter = keypoints[this.leftEyeOuter];
        const rightInner = keypoints[this.rightEyeInner];
        const rightOuter = keypoints[this.rightEyeOuter];
        
        // Calculate normalized iris position within eye (0-1)
        const leftIrisNormX = this._normalize(leftIris.x, leftOuter.x, leftInner.x);
        const rightIrisNormX = this._normalize(rightIris.x, rightOuter.x, rightInner.x);
        
        // Average both eyes
        const avgIrisX = (leftIrisNormX + rightIrisNormX) / 2;
        
        // For Y, use vertical position relative to eye height
        const leftEyeTop = keypoints[159]; // Upper eyelid
        const leftEyeBottom = keypoints[145]; // Lower eyelid
        const leftIrisNormY = this._normalize(leftIris.y, leftEyeTop.y, leftEyeBottom.y);
        
        const rightEyeTop = keypoints[386];
        const rightEyeBottom = keypoints[374];
        const rightIrisNormY = this._normalize(rightIris.y, rightEyeTop.y, rightEyeBottom.y);
        
        const avgIrisY = (leftIrisNormY + rightIrisNormY) / 2;
        
        // Map to screen coordinates using calibration
        this.targetGazeX = this._mapToScreen(avgIrisX, this.calibration.xMin, this.calibration.xMax);
        this.targetGazeY = this._mapToScreen(avgIrisY, this.calibration.yMin, this.calibration.yMax);
        
        // Apply smoothing
        this.gazeX += (this.targetGazeX - this.gazeX) * this.smoothingFactor;
        this.gazeY += (this.targetGazeY - this.gazeY) * this.smoothingFactor;
        
        // Clamp values
        this.gazeX = Math.max(0, Math.min(1, this.gazeX));
        this.gazeY = Math.max(0, Math.min(1, this.gazeY));
        
        // Draw debug visualization
        this._drawDebug(keypoints, leftIris, rightIris);
        
        // Callback with screen coordinates
        if (this.onGazeUpdate) {
            this.onGazeUpdate(
                this.gazeX * window.innerWidth,
                this.gazeY * window.innerHeight
            );
        }
    }
    
    _normalize(value, min, max) {
        if (max === min) return 0.5;
        return (value - min) / (max - min);
    }
    
    _mapToScreen(normalized, calibMin, calibMax) {
        // Map the calibrated range to full screen (0-1)
        if (calibMax === calibMin) return 0.5;
        return (normalized - calibMin) / (calibMax - calibMin);
    }
    
    _drawDebug(keypoints, leftIris, rightIris) {
        const ctx = this.faceCtx;
        ctx.clearRect(0, 0, this.faceCanvas.width, this.faceCanvas.height);
        
        // Draw iris circles
        ctx.fillStyle = 'rgba(99, 102, 241, 0.8)';
        
        // Left iris
        ctx.beginPath();
        ctx.arc(leftIris.x, leftIris.y, 5, 0, Math.PI * 2);
        ctx.fill();
        
        // Right iris
        ctx.beginPath();
        ctx.arc(rightIris.x, rightIris.y, 5, 0, Math.PI * 2);
        ctx.fill();
        
        // Draw eye contours
        const leftEyePoints = [33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246];
        const rightEyePoints = [362, 382, 381, 380, 374, 373, 390, 249, 263, 466, 388, 387, 386, 385, 384, 398];
        
        ctx.strokeStyle = 'rgba(99, 102, 241, 0.5)';
        ctx.lineWidth = 1;
        
        this._drawPath(ctx, keypoints, leftEyePoints);
        this._drawPath(ctx, keypoints, rightEyePoints);
    }
    
    _drawPath(ctx, keypoints, indices) {
        ctx.beginPath();
        const first = keypoints[indices[0]];
        if (!first) return;
        ctx.moveTo(first.x, first.y);
        
        for (let i = 1; i < indices.length; i++) {
            const point = keypoints[indices[i]];
            if (point) {
                ctx.lineTo(point.x, point.y);
            }
        }
        ctx.closePath();
        ctx.stroke();
    }
    
    _updateStatus(status, message) {
        console.log(`[EyeTracker] Status: ${status} - ${message}`);
        if (this.onStatusChange) {
            this.onStatusChange(status, message);
        }
    }
    
    getGazePosition() {
        return {
            x: this.gazeX * window.innerWidth,
            y: this.gazeY * window.innerHeight,
            normalized: { x: this.gazeX, y: this.gazeY }
        };
    }
}

// Export for use in main.js
window.EyeTracker = EyeTracker;
