import { useState, useRef, useCallback, useEffect } from "react";
import html2canvas from "html2canvas";
import confetti from "canvas-confetti";
import {
  Camera,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
  Printer,
  Sparkles,
} from "lucide-react";

type Screen = "info" | "photo" | "ratings" | "preview";

interface FormData {
  childName: string;
  adoptionDate: string;
  parentName: string;
  height: string;
  weight: string;
  photo: string | null;
  cuteRating: number;
  lovelyRating: number;
  cuddlyRating: number;
}

const initialFormData: FormData = {
  childName: "",
  adoptionDate: new Date().toISOString().split("T")[0],
  parentName: "",
  height: "",
  weight: "",
  photo: null,
  cuteRating: 0,
  lovelyRating: 0,
  cuddlyRating: 0,
};

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>("info");
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<Partial<Record<keyof FormData, string>>>(
    {},
  );
  const [countdown, setCountdown] = useState(0);
  const [isCapturing, setIsCapturing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const certificateRef = useRef<HTMLDivElement>(null);

  // Confetti effect on mount
  useEffect(() => {
    const duration = 3000;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.7 },
        colors: ["#FF4DA6", "#A6E7FF", "#C1E1C1", "#FFD700", "#FFC1CC"],
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.7 },
        colors: ["#FF4DA6", "#A6E7FF", "#C1E1C1", "#FFD700", "#FFC1CC"],
      });
      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };
    frame();
  }, [currentScreen]);

  const updateField = useCallback(
    (field: keyof FormData, value: string | number | null) => {
      setFormData((prev) => ({ ...prev, [field]: value }));
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    },
    [],
  );

  const validateScreen = useCallback(
    (screen: Screen): boolean => {
      const newErrors: Partial<Record<keyof FormData, string>> = {};

      if (screen === "info") {
        if (!formData.childName.trim()) newErrors.childName = "Required";
        if (!formData.adoptionDate) newErrors.adoptionDate = "Required";
        if (!formData.parentName.trim()) newErrors.parentName = "Required";
        if (!formData.height.trim()) newErrors.height = "Required";
        if (!formData.weight.trim()) newErrors.weight = "Required";
      } else if (screen === "photo") {
        if (!formData.photo) newErrors.photo = "Please take a photo";
      }

      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    },
    [formData],
  );

  const navigateTo = useCallback((screen: Screen) => {
    setCurrentScreen(screen);
    window.scrollTo(0, 0);
  }, []);

  const handleNext = useCallback(() => {
    if (currentScreen === "info" && validateScreen("info")) {
      navigateTo("photo");
    } else if (currentScreen === "photo" && validateScreen("photo")) {
      stopCamera();
      navigateTo("ratings");
    } else if (currentScreen === "ratings") {
      navigateTo("preview");
    }
  }, [currentScreen, validateScreen, navigateTo]);

  const handleBack = useCallback(() => {
    if (currentScreen === "photo") {
      stopCamera();
      navigateTo("info");
    } else if (currentScreen === "ratings") {
      navigateTo("photo");
    } else if (currentScreen === "preview") {
      navigateTo("ratings");
    }
  }, [currentScreen, navigateTo]);

  const handleReset = useCallback(() => {
    setFormData(initialFormData);
    setErrors({});
    stopCamera();
    navigateTo("info");
  }, [navigateTo]);

  // Camera functions
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
    } catch (err) {
      console.error("Camera error:", err);
      alert(
        "Could not access camera. Please ensure a webcam is connected and permissions are granted.",
      );
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !streamRef.current) return;

    setIsCapturing(true);
    setCountdown(3);

    let count = 3;
    const interval = setInterval(() => {
      count -= 1;
      if (count > 0) {
        setCountdown(count);
      } else {
        clearInterval(interval);
        setCountdown(0);

        // Actually capture the photo
        const video = videoRef.current;
        if (video) {
          const targetAspect = 2 / 3;
          const srcWidth = video.videoWidth;
          const srcHeight = video.videoHeight;
          let srcX = 0;
          let srcY = 0;
          let srcW = srcWidth;
          let srcH = srcHeight;

          if (srcWidth / srcHeight > targetAspect) {
            srcW = srcHeight * targetAspect;
            srcX = (srcWidth - srcW) / 2;
          } else if (srcWidth / srcHeight < targetAspect) {
            srcH = srcWidth / targetAspect;
            srcY = (srcHeight - srcH) / 2;
          }

          const canvas = document.createElement("canvas");
          canvas.width = 900;
          canvas.height = 1200;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            // Flip horizontally for mirror effect and draw center-cropped portrait image
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(
              video,
              srcX,
              srcY,
              srcW,
              srcH,
              0,
              0,
              canvas.width,
              canvas.height,
            );
            const photoData = canvas.toDataURL("image/jpeg", 0.9);
            updateField("photo", photoData);
          }
        }
        setIsCapturing(false);

        // Celebration confetti on capture
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.6 },
          colors: ["#FF4DA6", "#FFD700", "#A6E7FF"],
        });
      }
    }, 800);
  }, [updateField]);

  const retakePhoto = useCallback(() => {
    updateField("photo", null);
    setTimeout(() => startCamera(), 100);
  }, [updateField, startCamera]);

  // Print certificate
  const handlePrint = useCallback(async () => {
    if (!certificateRef.current) return;

    try {
      const canvas = await html2canvas(certificateRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: null,
        logging: false,
      });

      const printWindow = window.open("", "_blank");
      if (!printWindow) return;

      const imgData = canvas.toDataURL("image/png");
      printWindow.document.write(`
        <html>
          <head>
            <title>Adoption Certificate</title>
            <style>
              @page { size: A5 landscape; margin: 0; }
              body { margin: 0; padding: 0; display: flex; justify-content: center; align-items: center; }
              img { width: 210mm; height: 148mm; object-fit: contain; }
            </style>
          </head>
          <body>
            <img src="${imgData}" />
            <script>window.onload = () => { setTimeout(() => { window.print(); window.close(); }, 200); }</script>
          </body>
        </html>
      `);
      printWindow.document.close();

      // Reset after printing
      setTimeout(() => {
        handleReset();
      }, 1000);
    } catch (err) {
      console.error("Print error:", err);
      alert("Error generating print. Please try again.");
    }
  }, [handleReset]);

  // Heart rating component
  const HeartRating = ({
    label,
    value,
    onChange,
  }: {
    label: string;
    value: number;
    onChange: (v: number) => void;
  }) => (
    <div className="flex items-center gap-3">
      <span className="font-data text-lg font-bold text-[#6B5B95] w-24">
        {label}
      </span>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            className="heart-btn"
            onClick={() => onChange(i)}
            type="button"
          >
            <span className={i <= value ? "heart-filled" : "heart-empty"}>
              {i <= value ? "\u2665" : "\u2661"}
            </span>
          </button>
        ))}
      </div>
    </div>
  );

  // Step indicator
  const StepIndicator = () => {
    const steps: { key: Screen; label: string }[] = [
      { key: "info", label: "Info" },
      { key: "photo", label: "Photo" },
      { key: "ratings", label: "Ratings" },
      { key: "preview", label: "Preview" },
    ];
    const currentIndex = steps.findIndex((s) => s.key === currentScreen);

    return (
      <div className="flex items-center justify-center gap-3 mb-6">
        {steps.map((step, i) => (
          <div key={step.key} className="flex items-center gap-2">
            <div
              className={`step-dot ${i === currentIndex ? "active" : ""} ${i < currentIndex ? "completed" : ""}`}
            />
            <span
              className={`text-xs font-ui font-semibold ${i === currentIndex ? "text-[#FF4DA6]" : i < currentIndex ? "text-[#6B5B95]" : "text-[#C8B8D8]"}`}
            >
              {step.label}
            </span>
            {i < steps.length - 1 && (
              <div
                className={`w-8 h-0.5 mx-1 ${i < currentIndex ? "bg-[#C1E1C1]" : "bg-[#E8D5F0]"}`}
              />
            )}
          </div>
        ))}
      </div>
    );
  };

  // Certificate display component (used in preview and for printing)
  const CertificateDisplay = ({ isPrint = false }: { isPrint?: boolean }) => (
    <div
      ref={isPrint ? certificateRef : undefined}
      className="relative w-full max-w-[1000px] mx-auto"
      style={{ aspectRatio: "1.414/1" }}
    >
      {/* Certificate template background */}
      <img
        src="/certificate-template.jpg"
        alt="Certificate Template"
        className="absolute inset-0 w-full h-full object-fill rounded-[32px]"
        crossOrigin="anonymous"
      />

      {/* Decorative characters overlay */}
      <img
        src="/girl_crown.png"
        alt=""
        className="absolute -top-6 -left-4 w-24 h-24 object-contain z-10 float-animation"
      />
      <img
        src="/boy_hero.png"
        alt=""
        className="absolute -top-6 -right-4 w-24 h-24 object-contain z-10 float-animation-delayed"
      />
      <img
        src="/dino_green.png"
        alt=""
        className="absolute bottom-8 -left-6 w-28 h-28 object-contain z-10 float-animation"
      />
      <img
        src="/house_animals.png"
        alt=""
        className="absolute -bottom-4 -right-4 w-36 h-36 object-contain z-10 float-animation-delayed"
      />
      <img
        src="/cloud_smile.png"
        alt=""
        className="absolute top-12 left-16 w-16 h-16 object-contain z-10 opacity-80"
      />
      <img
        src="/cloud_smile.png"
        alt=""
        className="absolute top-12 right-20 w-14 h-14 object-contain z-10 opacity-80"
      />
      <img
        src="/baby_bib.png"
        alt=""
        className="absolute bottom-20 right-16 w-16 h-16 object-contain z-10 float-animation"
      />
      <img
        src="/balloons.png"
        alt=""
        className="absolute bottom-24 right-4 w-16 h-20 object-contain z-10 float-animation-delayed"
      />

      {/* Dynamic data overlay */}
      <div className="absolute inset-0 z-20 p-8">
        {/* Photo area */}
        <div className="absolute left-[5.5%] top-[24.5%] w-[30%] h-[46%] rounded-[20px] overflow-hidden border-4 border-dashed border-[#FF4DA6]/50">
          {formData.photo ? (
            <img
              src={formData.photo}
              alt="Captured"
              className="w-full h-full object-cover object-center"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-white/60">
              <Camera className="w-10 h-10 text-[#FF4DA6]/40" />
            </div>
          )}
        </div>

        {/* Text fields */}
        <div className="absolute left-[37%] top-[25.5%] w-[56%] space-y-2">
          <div className="flex items-baseline gap-3">
            <span className="font-data text-xl font-bold text-[#FF4DA6]">
              NAME:
            </span>
            <span className="font-data text-lg font-bold text-[#6B5B95] border-b-2 border-dashed border-[#FF4DA6] min-w-[200px] px-2">
              {formData.childName || "__________"}
            </span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="font-data text-xl font-bold text-[#FF4DA6]">
              ADOPTION DATE:
            </span>
            <span className="font-data text-lg font-bold text-[#6B5B95] border-b-2 border-dashed border-[#FF4DA6] min-w-[160px] px-2">
              {formData.adoptionDate || "__________"}
            </span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="font-data text-xl font-bold text-[#FF4DA6]">
              PARENT:
            </span>
            <span className="font-data text-lg font-bold text-[#6B5B95] border-b-2 border-dashed border-[#FF4DA6] min-w-[200px] px-2">
              {formData.parentName || "__________"}
            </span>
          </div>
          <div className="flex items-baseline gap-3">
            <span className="font-data text-xl font-bold text-[#FF4DA6]">
              HEIGHT/WEIGHT:
            </span>
            <span className="font-data text-lg font-bold text-[#6B5B95] border-b-2 border-dashed border-[#FF4DA6] min-w-[140px] px-2">
              {formData.height && formData.weight
                ? `${formData.height} / ${formData.weight}`
                : "__________"}
            </span>
          </div>
        </div>

        {/* Ratings */}
        <div className="absolute left-[37%] top-[62.5%] w-[56%] space-y-1">
          <HeartRating
            label="CUTE"
            value={formData.cuteRating}
            onChange={() => {}}
          />
          <HeartRating
            label="LOVELY"
            value={formData.lovelyRating}
            onChange={() => {}}
          />
          <HeartRating
            label="CUDDLY"
            value={formData.cuddlyRating}
            onChange={() => {}}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full rainbow-bg flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {/* Floating confetti canvas */}
      <canvas id="confetti-canvas" className="confetti-canvas" />

      {/* Main content container */}
      <div className="relative z-10 w-full max-w-4xl">
        {/* Logo / Header */}
        <div className="text-center mb-4">
          <h1 className="font-display text-4xl md:text-5xl tracking-wide">
            <span className="text-[#FF4DA6]">JOY</span>
            <span className="text-[#A6E7FF]">BOX</span>
            <span className="text-[#FF4DA6]"> DOLL</span>
          </h1>
          <p className="font-data text-lg text-[#6B5B95] mt-1">
            Adoption Certificate Kiosk
          </p>
        </div>

        {/* Step indicator */}
        <StepIndicator />

        {/* Screen: Customer Info */}
        {currentScreen === "info" && (
          <div className="screen-enter">
            <div className="certificate-card p-8 md:p-10">
              <h2 className="font-display text-3xl text-[#FF4DA6] text-center mb-8">
                <Sparkles className="inline-block w-7 h-7 mr-2 mb-1" />
                Enter Details
                <Sparkles className="inline-block w-7 h-7 ml-2 mb-1" />
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
                <div>
                  <label className="block font-data text-sm font-bold text-[#6B5B95] mb-2">
                    Child Name *
                  </label>
                  <input
                    type="text"
                    className="form-input-underline"
                    placeholder="Enter child's name"
                    value={formData.childName}
                    onChange={(e) => updateField("childName", e.target.value)}
                  />
                  {errors.childName && (
                    <p className="text-[#FF4DA6] text-xs mt-1 font-ui">
                      {errors.childName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-data text-sm font-bold text-[#6B5B95] mb-2">
                    Adoption Date *
                  </label>
                  <input
                    type="date"
                    className="form-input-underline"
                    value={formData.adoptionDate}
                    onChange={(e) =>
                      updateField("adoptionDate", e.target.value)
                    }
                  />
                  {errors.adoptionDate && (
                    <p className="text-[#FF4DA6] text-xs mt-1 font-ui">
                      {errors.adoptionDate}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-data text-sm font-bold text-[#6B5B95] mb-2">
                    Parent Name *
                  </label>
                  <input
                    type="text"
                    className="form-input-underline"
                    placeholder="Enter parent's name"
                    value={formData.parentName}
                    onChange={(e) => updateField("parentName", e.target.value)}
                  />
                  {errors.parentName && (
                    <p className="text-[#FF4DA6] text-xs mt-1 font-ui">
                      {errors.parentName}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-data text-sm font-bold text-[#6B5B95] mb-2">
                      Height (cm) *
                    </label>
                    <input
                      type="text"
                      className="form-input-underline"
                      placeholder="e.g. 120"
                      value={formData.height}
                      onChange={(e) => updateField("height", e.target.value)}
                    />
                    {errors.height && (
                      <p className="text-[#FF4DA6] text-xs mt-1 font-ui">
                        {errors.height}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block font-data text-sm font-bold text-[#6B5B95] mb-2">
                      Weight (kg) *
                    </label>
                    <input
                      type="text"
                      className="form-input-underline"
                      placeholder="e.g. 25"
                      value={formData.weight}
                      onChange={(e) => updateField("weight", e.target.value)}
                    />
                    {errors.weight && (
                      <p className="text-[#FF4DA6] text-xs mt-1 font-ui">
                        {errors.weight}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-center mt-10">
                <button
                  className="btn-primary flex items-center gap-2"
                  onClick={handleNext}
                >
                  Next Step <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Screen: Photo Capture */}
        {currentScreen === "photo" && (
          <div className="screen-enter">
            <div className="certificate-card p-6 md:p-8">
              <h2 className="font-display text-3xl text-[#FF4DA6] text-center mb-6">
                <Camera className="inline-block w-7 h-7 mr-2 mb-1" />
                Take a Photo
              </h2>

              <div className="flex flex-col items-center">
                {/* Photo frame */}
                <div className="relative w-full max-w-md aspect-[2/3] photo-frame bg-white mb-6">
                  {!formData.photo ? (
                    <>
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="w-full h-full object-cover object-center"
                        style={{ transform: "scaleX(-1)" }}
                      />
                      {isCapturing && countdown > 0 && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 z-20">
                          <span className="countdown-number">{countdown}</span>
                        </div>
                      )}
                      {!streamRef.current && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#FFF5F8]">
                          <Camera className="w-16 h-16 text-[#FF4DA6]/40 mb-4" />
                          <button
                            className="btn-primary flex items-center gap-2"
                            onClick={startCamera}
                          >
                            <Camera className="w-5 h-5" /> Start Camera
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <img
                        src={formData.photo}
                        alt="Captured"
                        className="w-full h-full object-cover object-center"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 hover:opacity-100 transition-opacity">
                        <button
                          className="btn-secondary flex items-center gap-2"
                          onClick={retakePhoto}
                        >
                          <RotateCcw className="w-5 h-5" /> Retake
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {errors.photo && (
                  <p className="text-[#FF4DA6] text-sm mb-4 font-ui">
                    {errors.photo}
                  </p>
                )}

                {/* Action buttons */}
                <div className="flex gap-4 flex-wrap justify-center">
                  {!formData.photo ? (
                    <>
                      {streamRef.current && (
                        <button
                          className="btn-primary flex items-center gap-2"
                          onClick={capturePhoto}
                          disabled={isCapturing}
                        >
                          <Camera className="w-5 h-5" />
                          {isCapturing ? "Capturing..." : "Capture Photo"}
                        </button>
                      )}
                      <button
                        className="btn-secondary flex items-center gap-2 text-sm"
                        onClick={() => updateField("photo", "/test-photo.jpg")}
                      >
                        <Sparkles className="w-4 h-4" /> Use Sample Photo
                      </button>
                    </>
                  ) : (
                    <button
                      className="btn-secondary flex items-center gap-2"
                      onClick={retakePhoto}
                    >
                      <RotateCcw className="w-5 h-5" /> Retake Photo
                    </button>
                  )}
                </div>
              </div>

              <div className="flex justify-between mt-8 max-w-md mx-auto">
                <button
                  className="btn-secondary flex items-center gap-2 text-base py-2 px-5"
                  onClick={handleBack}
                >
                  <ChevronLeft className="w-4 h-4" /> Back
                </button>
                <button
                  className="btn-primary flex items-center gap-2 text-base py-2 px-5"
                  onClick={handleNext}
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Screen: Personality Ratings */}
        {currentScreen === "ratings" && (
          <div className="screen-enter">
            <div className="certificate-card p-8 md:p-10">
              <h2 className="font-display text-3xl text-[#FF4DA6] text-center mb-10">
                <Sparkles className="inline-block w-7 h-7 mr-2 mb-1" />
                Rate Your Doll
                <Sparkles className="inline-block w-7 h-7 ml-2 mb-1" />
              </h2>

              <div className="flex flex-col items-center gap-8">
                <div className="bg-[#FFF5F8] rounded-2xl p-6 w-full max-w-md">
                  <HeartRating
                    label="CUTE"
                    value={formData.cuteRating}
                    onChange={(v) => updateField("cuteRating", v)}
                  />
                </div>

                <div className="bg-[#F0FAFF] rounded-2xl p-6 w-full max-w-md">
                  <HeartRating
                    label="LOVELY"
                    value={formData.lovelyRating}
                    onChange={(v) => updateField("lovelyRating", v)}
                  />
                </div>

                <div className="bg-[#F0FFF0] rounded-2xl p-6 w-full max-w-md">
                  <HeartRating
                    label="CUDDLY"
                    value={formData.cuddlyRating}
                    onChange={(v) => updateField("cuddlyRating", v)}
                  />
                </div>
              </div>

              <div className="flex justify-between mt-10 max-w-md mx-auto">
                <button
                  className="btn-secondary flex items-center gap-2 text-base py-2 px-5"
                  onClick={handleBack}
                >
                  <ChevronLeft className="w-4 h-4" /> Back
                </button>
                <button
                  className="btn-primary flex items-center gap-2 text-base py-2 px-5"
                  onClick={handleNext}
                >
                  Preview <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Screen: Certificate Preview */}
        {currentScreen === "preview" && (
          <div className="screen-enter">
            <div className="flex flex-col items-center">
              {/* Certificate preview */}
              <div className="w-full mb-6">
                <CertificateDisplay />
              </div>

              {/* Hidden print area */}
              <div id="print-area" className="fixed -left-[9999px] top-0">
                <CertificateDisplay isPrint />
              </div>

              {/* Action buttons */}
              <div className="flex gap-4 flex-wrap justify-center">
                <button
                  className="btn-secondary flex items-center gap-2 text-base py-2 px-5"
                  onClick={handleBack}
                >
                  <ChevronLeft className="w-4 h-4" /> Back
                </button>
                <button
                  className="btn-primary flex items-center gap-2 bg-[#C1E1C1] text-[#6B5B95]"
                  onClick={handleReset}
                >
                  <RotateCcw className="w-5 h-5" /> New Certificate
                </button>
                <button
                  className="btn-primary flex items-center gap-2"
                  onClick={handlePrint}
                >
                  <Printer className="w-5 h-5" /> Print Certificate
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Social links footer */}
        <div className="flex justify-center items-center gap-4 mt-6">
          <div className="flex items-center gap-2 bg-white/80 backdrop-blur-sm rounded-full px-5 py-2 shadow-md">
            <span className="font-data text-sm font-bold text-[#6B5B95]">
              JOYBOX_ID
            </span>
            <span className="text-[#C8B8D8]">|</span>
            <span className="text-xs text-[#6B5B95]/70 font-ui">
              Follow us on social media
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
