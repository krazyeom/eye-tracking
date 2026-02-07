/**
 * Particle System - Google Antigravity Style
 * Colorful rectangular shards that are repelled by cursor/gaze
 */

class Particle {
    constructor(x, y, canvas) {
        this.canvas = canvas;
        this.x = x;
        this.y = y;
        this.originX = x;
        this.originY = y;
        
        // Velocity
        this.vx = 0;
        this.vy = 0;
        
        // Physical properties
        this.friction = 0.92;
        this.springFactor = 0.01;
        this.repelRadius = 150;
        this.repelStrength = 8;
        
        // Visual properties
        this.width = Math.random() * 4 + 2;
        this.height = Math.random() * 12 + 4;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotationSpeed = (Math.random() - 0.5) * 0.02;
        
        // Colors - Google palette
        const colors = [
            '#4285f4', // Blue
            '#ea4335', // Red
            '#fbbc05', // Yellow
            '#34a853', // Green
            '#a855f7', // Purple
            '#6366f1', // Indigo
        ];
        this.color = colors[Math.floor(Math.random() * colors.length)];
        this.alpha = Math.random() * 0.5 + 0.5;
        
        // Idle drift
        this.driftPhase = Math.random() * Math.PI * 2;
        this.driftSpeed = Math.random() * 0.002 + 0.001;
        this.driftAmount = Math.random() * 0.5 + 0.2;
    }
    
    update(repelX, repelY, isActive) {
        // Calculate distance to repel point
        const dx = this.x - repelX;
        const dy = this.y - repelY;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        // Apply repulsion force if within radius and tracking is active
        if (distance < this.repelRadius && isActive) {
            const force = (this.repelRadius - distance) / this.repelRadius;
            const angle = Math.atan2(dy, dx);
            this.vx += Math.cos(angle) * force * this.repelStrength;
            this.vy += Math.sin(angle) * force * this.repelStrength;
            
            // Add some rotation when pushed
            this.rotationSpeed += (Math.random() - 0.5) * 0.05 * force;
        }
        
        // Spring back to original position
        const returnDx = this.originX - this.x;
        const returnDy = this.originY - this.y;
        this.vx += returnDx * this.springFactor;
        this.vy += returnDy * this.springFactor;
        
        // Apply idle drift
        this.driftPhase += this.driftSpeed;
        const driftX = Math.sin(this.driftPhase) * this.driftAmount;
        const driftY = Math.cos(this.driftPhase * 1.3) * this.driftAmount;
        
        // Apply friction
        this.vx *= this.friction;
        this.vy *= this.friction;
        
        // Update position
        this.x += this.vx + driftX * 0.1;
        this.y += this.vy + driftY * 0.1;
        
        // Update rotation
        this.rotation += this.rotationSpeed;
        this.rotationSpeed *= 0.98;
    }
    
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rotation);
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        
        // Draw rounded rectangle
        const w = this.width;
        const h = this.height;
        const r = Math.min(w, h) * 0.3;
        
        ctx.beginPath();
        ctx.moveTo(-w/2 + r, -h/2);
        ctx.lineTo(w/2 - r, -h/2);
        ctx.quadraticCurveTo(w/2, -h/2, w/2, -h/2 + r);
        ctx.lineTo(w/2, h/2 - r);
        ctx.quadraticCurveTo(w/2, h/2, w/2 - r, h/2);
        ctx.lineTo(-w/2 + r, h/2);
        ctx.quadraticCurveTo(-w/2, h/2, -w/2, h/2 - r);
        ctx.lineTo(-w/2, -h/2 + r);
        ctx.quadraticCurveTo(-w/2, -h/2, -w/2 + r, -h/2);
        ctx.closePath();
        ctx.fill();
        
        ctx.restore();
    }
}

class ParticleSystem {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.particles = [];
        this.repelX = -1000;
        this.repelY = -1000;
        this.isActive = true;
        this.particleDensity = 0.00015; // particles per pixel²
        
        this.resize();
        this.init();
        
        window.addEventListener('resize', () => this.resize());
    }
    
    resize() {
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = window.innerWidth * dpr;
        this.canvas.height = window.innerHeight * dpr;
        this.canvas.style.width = window.innerWidth + 'px';
        this.canvas.style.height = window.innerHeight + 'px';
        this.ctx.scale(dpr, dpr);
        
        // Reinitialize particles on resize
        if (this.particles.length > 0) {
            this.init();
        }
    }
    
    init() {
        this.particles = [];
        const area = window.innerWidth * window.innerHeight;
        const particleCount = Math.floor(area * this.particleDensity);
        
        // Create grid-based distribution with some randomness
        const cols = Math.ceil(Math.sqrt(particleCount * (window.innerWidth / window.innerHeight)));
        const rows = Math.ceil(particleCount / cols);
        const cellWidth = window.innerWidth / cols;
        const cellHeight = window.innerHeight / rows;
        
        for (let i = 0; i < cols; i++) {
            for (let j = 0; j < rows; j++) {
                // Random position within cell
                const x = (i + 0.2 + Math.random() * 0.6) * cellWidth;
                const y = (j + 0.2 + Math.random() * 0.6) * cellHeight;
                this.particles.push(new Particle(x, y, this.canvas));
            }
        }
    }
    
    setRepelPoint(x, y) {
        this.repelX = x;
        this.repelY = y;
    }
    
    setActive(active) {
        this.isActive = active;
    }
    
    update() {
        for (const particle of this.particles) {
            particle.update(this.repelX, this.repelY, this.isActive);
        }
    }
    
    draw() {
        // Clear with background color
        this.ctx.fillStyle = '#f8f9fa';
        this.ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
        
        // Draw all particles
        for (const particle of this.particles) {
            particle.draw(this.ctx);
        }
    }
    
    render() {
        this.update();
        this.draw();
    }
}

// Export for use in main.js
window.ParticleSystem = ParticleSystem;
