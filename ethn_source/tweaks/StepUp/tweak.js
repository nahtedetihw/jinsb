// --- Preferences (replaces Cephei HBPreferences) ---
const enabled = true;
const volumeStepper = 16;           // built-in speaker step (%)
const volumeStepperHeadphones = 16; // headphones / Bluetooth step (%)

// --- Helper: Check if audio is routing to Built-In Speaker ---
function isPlayingOnBuiltInSpeaker() {
    const AVAudioSession = ObjC.classes.AVAudioSession;
    const session = AVAudioSession.sharedInstance();
    const outputs = session.currentRoute().outputs();
    const count = outputs.count();

    for (let i = 0; i < count; i++) {
        const port = outputs.objectAtIndex_(i);
        if (port.portType().toString() === "Speaker") { // AVAudioSessionPortBuiltInSpeaker
            return true;
        }
    }
    return false;
}

// --- Helper: Clamp volume between 0.0 and 1.0 ---
function clampVolume(vol) {
    return Math.max(0.0, Math.min(1.0, vol));
}

if (enabled) {
    const SBVolumeControl = ObjC.classes.SBVolumeControl;
    const SBVolumeHUDSettings = ObjC.classes.SBVolumeHUDSettings;

    // - (void)decreaseVolume
    const origDecrease = SBVolumeControl["- decreaseVolume"].implementation;
    SBVolumeControl["- decreaseVolume"].implementation = new NativeCallback(function (self, _cmd) {
        origDecrease(self, _cmd);
        const vc = new ObjC.Object(self);
        const step = (isPlayingOnBuiltInSpeaker() ? volumeStepper : volumeStepperHeadphones) / 100.0;
        const nextVol = clampVolume(vc._effectiveVolume() - step);
        vc.setActiveCategoryVolume_(nextVol);
    }, "void", ["pointer", "pointer"]);

    // - (void)increaseVolume
    const origIncrease = SBVolumeControl["- increaseVolume"].implementation;
    SBVolumeControl["- increaseVolume"].implementation = new NativeCallback(function (self, _cmd) {
        origIncrease(self, _cmd);
        const vc = new ObjC.Object(self);
        const step = (isPlayingOnBuiltInSpeaker() ? volumeStepper : volumeStepperHeadphones) / 100.0;
        const nextVol = clampVolume(vc._effectiveVolume() + step);
        vc.setActiveCategoryVolume_(nextVol);
    }, "void", ["pointer", "pointer"]);

    // - (void)changeVolumeByDelta:(float)arg1  (no-op override)
    SBVolumeControl["- changeVolumeByDelta:"].implementation = new NativeCallback(function (self, _cmd, arg1) {
        // intentionally empty
    }, "void", ["pointer", "pointer", "float"]);

    // - (float)volumeStepUp -> return 0
    SBVolumeControl["- volumeStepUp"].implementation = new NativeCallback(function (self, _cmd) {
        return 0.0;
    }, "float", ["pointer", "pointer"]);

    // - (float)volumeStepDown -> return 0
    SBVolumeControl["- volumeStepDown"].implementation = new NativeCallback(function (self, _cmd) {
        return 0.0;
    }, "float", ["pointer", "pointer"]);

    // SBVolumeHUDSettings: - (float)volumeStepDelta -> return 0
    SBVolumeHUDSettings["- volumeStepDelta"].implementation = new NativeCallback(function (self, _cmd) {
        return 0.0;
    }, "float", ["pointer", "pointer"]);
}
