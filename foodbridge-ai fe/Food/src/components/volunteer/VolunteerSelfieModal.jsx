import { useState, useRef, useEffect } from "react";
import { Camera, Video, RefreshCw, Upload, CheckCircle2, X, AlertCircle, Check } from "lucide-react";
import { api } from "../../services/api";
import { processProfileImage } from "../../utils/imageCropper";
export default function VolunteerSelfieModal({
  isOpen,
  onClose,
  onPhotoSaved,
  currentPhotoUrl
}) {
  const [activeTab, setActiveTab] = useState("camera");
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [stream, setStream] = useState(null);
  const [cameraError, setCameraError] = useState(null);
  const [snappedImage, setSnappedImage] = useState(null);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setIsCameraActive(false);
  };
  const startCamera = async () => {
    setCameraError(null);
    setError(null);
    setSnappedImage(null);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 640 }
        },
        audio: false
      });
      setStream(mediaStream);
      setIsCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Selfie camera access failed:", err);
      setCameraError("Camera access denied or unavailable. Please enable camera permissions or upload an image file.");
      setIsCameraActive(false);
    }
  };
  useEffect(() => {
    if (isCameraActive && videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [isCameraActive, stream]);
  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setSnappedImage(null);
      setUploadedImage(null);
      setError(null);
      setSuccessMsg(null);
    }
  }, [isOpen]);
  if (!isOpen) return null;
  const takeSnap = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current || document.createElement("canvas");
    const targetSize = 400;
    canvas.width = targetSize;
    canvas.height = targetSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setError("Failed to capture picture. Try again.");
      return;
    }
    const vWidth = video.videoWidth || 640;
    const vHeight = video.videoHeight || 480;
    const minSide = Math.min(vWidth, vHeight);
    const sx = (vWidth - minSide) / 2;
    const sy = (vHeight - minSide) / 2;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetSize, targetSize);
    ctx.drawImage(video, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    setSnappedImage(dataUrl);
    stopCamera();
  };
  const handleRetake = () => {
    setSnappedImage(null);
    startCamera();
  };
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const croppedDataUrl = await processProfileImage(file, {
        maxSizeMB: 5,
        targetSizePx: 400,
        quality: 0.88
      });
      setUploadedImage(croppedDataUrl);
    } catch (err) {
      setError(err.message || "Failed to process image file.");
    } finally {
      e.target.value = "";
    }
  };
  const handleSavePhoto = async (photoDataUrl) => {
    setSaving(true);
    setError(null);

    const token = localStorage.getItem("foodbridge_token");
    if (!token) {
      onPhotoSaved(photoDataUrl);
      setSuccessMsg("Selfie captured successfully!");
      setTimeout(() => {
        stopCamera();
        onClose();
      }, 800);
      setSaving(false);
      return;
    }

    try {
      await api.profile.update({
        profilePhoto: photoDataUrl
      });
      setSuccessMsg("Selfie saved and volunteer profile photo updated!");
      onPhotoSaved(photoDataUrl);
      setTimeout(() => {
        stopCamera();
        onClose();
      }, 1000);
    } catch (err) {
      setError(err.message || "Failed to update profile photo.");
    } finally {
      setSaving(false);
    }
  };
  const selectedPhoto = activeTab === "camera" ? snappedImage : uploadedImage;
  return <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-100 max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">
        
        {
    /* Modal Header */
  }
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm tracking-tight text-white flex items-center gap-1.5">
                <span>Volunteer Profile Photo</span>
                <span className="bg-emerald-500/20 text-emerald-300 text-[9px] font-black uppercase px-2 py-0.5 rounded border border-emerald-500/30">
                  Identity Selfie
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 font-medium">Capture a selfie or upload an image from your device</p>
            </div>
          </div>
          <button
    onClick={() => {
      stopCamera();
      onClose();
    }}
    className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
  >
            <X className="w-5 h-5" />
          </button>
        </div>

        {
    /* Modal Content */
  }
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          
          {error && <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-center gap-2 text-xs font-bold font-mono">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>}

          {successMsg && <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center gap-2 text-xs font-bold font-mono">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>}

          {
    /* Mode Switcher Tabs */
  }
          <div className="flex bg-slate-100 p-1 rounded-2xl gap-1">
            <button
    type="button"
    onClick={() => {
      setActiveTab("camera");
      setError(null);
    }}
    className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${activeTab === "camera" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
  >
              <Camera className="w-3.5 h-3.5 text-emerald-600" />
              <span>Take Selfie Camera</span>
            </button>

            <button
    type="button"
    onClick={() => {
      setActiveTab("upload");
      stopCamera();
      setError(null);
    }}
    className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${activeTab === "upload" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"}`}
  >
              <Upload className="w-3.5 h-3.5 text-emerald-600" />
              <span>Upload File</span>
            </button>
          </div>

          {
    /* TAB 1: CAMERA SELFIE */
  }
          {activeTab === "camera" && <div className="space-y-4">
              
              {
    /* Snapshot Taken View */
  }
              {snappedImage ? <div className="space-y-4 text-center">
                  <div className="relative inline-block mx-auto">
                    <img
    src={snappedImage}
    alt="Selfie Preview"
    className="w-56 h-56 rounded-3xl object-cover border-4 border-emerald-500 shadow-xl"
  />
                    <span className="absolute bottom-2 right-2 bg-emerald-600 text-white p-1.5 rounded-full shadow-md">
                      <Check className="w-4 h-4" />
                    </span>
                  </div>

                  <p className="text-xs font-bold text-slate-700">Selfie captured! Review photo or retake before confirming.</p>

                  <div className="flex items-center justify-center gap-3">
                    <button
    type="button"
    onClick={handleRetake}
    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all flex items-center gap-1.5 cursor-pointer"
  >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Retake Selfie</span>
                    </button>

                    <button
    type="button"
    onClick={() => handleSavePhoto(snappedImage)}
    disabled={saving}
    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
  >
                      {saving ? <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Saving...</span>
                        </> : <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Use Photo & Save</span>
                        </>}
                    </button>
                  </div>
                </div> : (
    /* Live Camera Feed or Start Camera Button */
    <div className="space-y-4">
                  {isCameraActive ? <div className="space-y-3">
                      <div className="relative w-full aspect-square max-w-[320px] mx-auto rounded-3xl overflow-hidden bg-slate-950 border-2 border-emerald-500 shadow-inner flex items-center justify-center">
                        <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      className="w-full h-full object-cover transform -scale-x-100"
    />
                        <div className="absolute inset-0 border-2 border-dashed border-emerald-400/40 rounded-full pointer-events-none m-6" />
                        <span className="absolute top-3 left-3 bg-red-600 text-white text-[9px] font-black uppercase px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                          <span className="w-1.5 h-1.5 rounded-full bg-white" />
                          Live Camera
                        </span>
                      </div>

                      <div className="flex items-center justify-center gap-3">
                        <button
      type="button"
      onClick={takeSnap}
      className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-lg flex items-center gap-2 transition-all cursor-pointer"
    >
                          <Camera className="w-4 h-4" />
                          <span>Capture Selfie</span>
                        </button>

                        <button
      type="button"
      onClick={stopCamera}
      className="px-4 py-3 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-2xl transition-all cursor-pointer"
    >
                          Cancel Camera
                        </button>
                      </div>
                    </div> : <div className="border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center space-y-4 bg-slate-50">
                      <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                        <Camera className="w-8 h-8" />
                      </div>

                      <div>
                        <h4 className="font-extrabold text-sm text-slate-800">Open Camera for Selfie</h4>
                        <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                          Position your face clearly in front of your device camera.
                        </p>
                      </div>

                      {cameraError && <p className="text-xs font-bold text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                          {cameraError}
                        </p>}

                      <button
      type="button"
      onClick={startCamera}
      className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-2xl shadow-md inline-flex items-center gap-2 transition-all cursor-pointer"
    >
                        <Video className="w-4 h-4" />
                        <span>Open Camera</span>
                      </button>
                    </div>}
                </div>
  )}
            </div>}

          {
    /* TAB 2: FILE UPLOAD */
  }
          {activeTab === "upload" && <div className="space-y-4">
              {uploadedImage ? <div className="space-y-4 text-center">
                  <div className="relative inline-block mx-auto">
                    <img
    src={uploadedImage}
    alt="Uploaded Preview"
    className="w-56 h-56 rounded-3xl object-cover border-4 border-emerald-500 shadow-xl"
  />
                  </div>

                  <p className="text-xs font-bold text-slate-700">Image file processed & cropped!</p>

                  <div className="flex items-center justify-center gap-3">
                    <label className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer inline-flex items-center gap-1.5">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Choose Different File</span>
                      <input
    type="file"
    accept="image/jpeg,image/jpg,image/png,image/webp"
    onChange={handleFileUpload}
    className="hidden"
  />
                    </label>

                    <button
    type="button"
    onClick={() => handleSavePhoto(uploadedImage)}
    disabled={saving}
    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs uppercase tracking-wider rounded-xl transition-all flex items-center gap-2 shadow-md cursor-pointer disabled:opacity-50"
  >
                      {saving ? <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Saving...</span>
                        </> : <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Save Profile Photo</span>
                        </>}
                    </button>
                  </div>
                </div> : <div className="border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center space-y-4 bg-slate-50">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <Upload className="w-8 h-8" />
                  </div>

                  <div>
                    <h4 className="font-extrabold text-sm text-slate-800">Upload Photo from Device</h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                      Supports JPG, JPEG, PNG, or WEBP (Max size 5 MB).
                    </p>
                  </div>

                  <label className="cursor-pointer inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-extrabold text-xs uppercase tracking-wider transition-all shadow-md">
                    <Upload className="w-4 h-4" />
                    <span>Select Image File</span>
                    <input
    type="file"
    accept="image/jpeg,image/jpg,image/png,image/webp"
    onChange={handleFileUpload}
    className="hidden"
  />
                  </label>
                </div>}
            </div>}

        </div>

        {
    /* Modal Footer */
  }
        <div className="bg-slate-50 px-6 py-3.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 shrink-0">
          <span>Supported: JPG, JPEG, PNG, WEBP (Max 5MB)</span>
          <button
    type="button"
    onClick={() => {
      stopCamera();
      onClose();
    }}
    className="font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
  >
            Close
          </button>
        </div>

        {
    /* Hidden Canvas for Camera Snapping */
  }
        <canvas ref={canvasRef} className="hidden" />

      </div>
    </div>;
}
