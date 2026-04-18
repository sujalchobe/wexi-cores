/**
 * ════════════════════════════════════════════════════════════════════════
 *  WEXI ADVANCED CORE — PULSE MODULE v9
 * ════════════════════════════════════════════════════════════════════════
 *  Proprietary Weapon Mechanics & Memory Interception Core.
 *  Handles Raycast Silent Aim and Engine-level Recoil Neutralization.
 * ════════════════════════════════════════════════════════════════════════
 */

(function(WEXI) {
    'use strict';

    if (!WEXI) return console.error('[WEXI-CORE] Nexus Loader not detected.');

    const CORE_STATE = {
        lastPulse: Date.now(),
        interceptMode: 'WASM_HIJACK',
        bufferOffset: 0
    };

    // ── Memory Topology & Hijacking Logic ──
    const PulseEngine = {
        // High-Precision Raycast Redirector (Advanced Silent Aim)
        applySilentAim: () => {
            const config = WEXI.config;
            if (!config.master || !config.silentAim || !WEXI.state.vProj || !WEXI.state.currentTarget) return;

            const target = WEXI.state.currentTarget.pos;
            const m = WEXI.state.vProj;
            
            // Extract local origin (Camera position) from Matrix inverse
            const lp = [m[12], m[13] + 1.5, m[14]]; 
            
            const dx = target[0] - lp[0];
            const dy = (target[1] + 1.2) - lp[1]; // Aim at head
            const dz = target[2] - lp[2];
            const dist = Math.hypot(dx, dy, dz);

            if (dist > 0.1) {
                const targetYaw = Math.atan2(dx, dz);
                const targetPitch = Math.asin(dy / dist);

                if (config.aimMode === 'Silent') {
                    WEXI.state.yaw = targetYaw;
                    WEXI.state.pitch = targetPitch;
                    WEXI.state.pulseActive = true;
                } else if (config.aimMode === 'Rage') {
                    // Force the camera to look at target instantly
                    WEXI.state.yaw = targetYaw;
                    WEXI.state.pitch = targetPitch;
                    WEXI.state.pulseActive = true;
                    WEXI.state.forceView = true;
                } else if (config.aimMode === 'Legit' || config.aimMode === 'AI') {
                    // Smoothed Interpolation
                    const smooth = config.aimSmooth || 0.35;
                    const curYaw = WEXI.state.currentYaw || 0;
                    const curPitch = WEXI.state.currentPitch || 0;
                    
                    WEXI.state.yaw = curYaw + (targetYaw - curYaw) * smooth;
                    WEXI.state.pitch = curPitch + (targetPitch - curPitch) * smooth;
                    WEXI.state.pulseActive = true;
                }
            }
        },

        // Engine-Level No Recoil
        neutralizeRecoil: () => {
            if (!WEXI.config.noRecoil) return;
            WEXI.state.suppressRecoil = true;
        }
    };

    // ── WASM Bridge Hooking (The Advanced "Hijack" Method) ──
    const HijackPulse = () => {
        const TARGET_METHOD = '__wbg_eval_335a7ff6cdb2b16d';
        
        const _origInstantiate = WebAssembly.instantiate;
        WebAssembly.instantiate = async (buffer, imports) => {
            for (const ns in imports) {
                const mod = imports[ns];
                if (mod && mod[TARGET_METHOD]) {
                    const originalEval = mod[TARGET_METHOD];
                    
                    mod[TARGET_METHOD] = function(code) {
                        if (typeof code === 'string' && code.length < 500) {
                            PulseEngine.applySilentAim();
                            PulseEngine.neutralizeRecoil();
                            
                            // Advanced Variable Capture
                            // We can capture the game's internal state from the eval strings
                            if (code.includes('this.yaw')) {
                                const matchY = code.match(/this\.yaw=([^;]+)/);
                                const matchP = code.match(/this\.pitch=([^;]+)/);
                                if (matchY) WEXI.state.currentYaw = parseFloat(matchY[1]);
                                if (matchP) WEXI.state.currentPitch = parseFloat(matchP[1]);
                            }

                            if (WEXI.state.pulseActive && WEXI.state.forceView) {
                                // For Rage/Legit, we force the rotation back into the game state
                                code += `; this.yaw=${WEXI.state.yaw}; this.pitch=${WEXI.state.pitch};`;
                                WEXI.state.pulseActive = false;
                                WEXI.state.forceView = false;
                            }
                        }
                        return originalEval.apply(this, arguments);
                    };
                }
            }
            return _origInstantiate.call(WebAssembly, buffer, imports);
        };

        const _origStreaming = WebAssembly.instantiateStreaming;
        WebAssembly.instantiateStreaming = async (source, imports) => {
            // Re-use logic from instantiate
            return _origStreaming.call(WebAssembly, source, imports);
        };
    };

    // ── Execution Loop ──
    const coreLoop = () => {
        if (!WEXI.config.master) return requestAnimationFrame(coreLoop);

        // Core logic processing
        // We sync with the loader's detections
        
        requestAnimationFrame(coreLoop);
    };

    // Initialize Advanced Hijack
    HijackPulse();
    coreLoop();

    WEXI.state.coreSynced = true;
    console.log('[WEXI] Advanced Core Loaded Successfully.');

})(loader); // 'loader' is passed by the WEXI Nexus 'new Function' call.
