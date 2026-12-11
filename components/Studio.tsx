"use client";

import Link from "next/link";
import NextImage from "next/image";
import { DeviceDate } from "@/components/DeviceDate";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  ChevronDown,
  CircleHelp,
  Download,
  LoaderCircle,
  Plane,
  QrCode,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  StopCircle,
  SwitchCamera,
  Timer,
  X,
} from "lucide-react";
import { ChangeEvent, useCallback, useEffect, useRef, useState } from "react";
import { uploadPresigned } from "@vercel/blob/client";
import QRCode from "qrcode";
import {
  DEFAULT_SETTINGS,
  drawPhotobooth,
  FILTERS,
  FilterId,
  FilterSettings,
  FRAMES,
  FrameId,
  getFilterCss,
  getPhotoSlotAspectRatio,
  getPhotoboothCanvasDimensions,
  getTemperatureColor,
} from "@/lib/photobooth";

type CameraOption = { deviceId: string; label: string };
const PHOTO_COUNTS = [1, 2, 3, 4] as const;
type PhotoCount = (typeof PHOTO_COUNTS)[number];

export default function Studio() {
  const cameraColumnRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const qrAutoStartedRef = useRef(false);
  const [streamActive, setStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [cameraOptions, setCameraOptions] = useState<CameraOption[]>([]);
  const [livePreviewSize, setLivePreviewSize] = useState<{ width: number; height: number } | null>(null);
  const [resultPreviewSize, setResultPreviewSize] = useState<{ width: number; height: number } | null>(null);
  const [cameraId, setCameraId] = useState("");
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [filter, setFilter] = useState<FilterId>("original");
  const [frameId, setFrameId] = useState<FrameId>("ubsi");
  const [settings, setSettings] = useState<FilterSettings>(DEFAULT_SETTINGS);
  const [photoCount, setPhotoCount] = useState<PhotoCount>(3);
  const [photos, setPhotos] = useState<string[]>([]);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [retakeIndex, setRetakeIndex] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [shareNotice, setShareNotice] = useState("");
  const [exporting, setExporting] = useState(false);
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [compositionRevision, setCompositionRevision] = useState(0);
  const [qrState, setQrState] = useState<"idle" | "uploading" | "ready" | "error">("idle");
  const [qrData, setQrData] = useState("");
  const [qrExpiresAt, setQrExpiresAt] = useState<number | null>(null);
  const [qrCompositionRevision, setQrCompositionRevision] = useState<number | null>(null);
  const [qrError, setQrError] = useState("");

  const selectedFrame = FRAMES.find((frame) => frame.id === frameId) ?? FRAMES[5];
  const photoAspectRatio = getPhotoSlotAspectRatio(selectedFrame, photoCount);
  const printDimensions = getPhotoboothCanvasDimensions();
  const printAspectRatio = printDimensions.width / printDimensions.height;
  const printAspectLabel = "1:3";
  const cssFilter = getFilterCss(filter, settings);
  const temperatureColor = getTemperatureColor(settings.temperature);

  useEffect(() => {
    const cameraColumn = cameraColumnRef.current;
    if (!cameraColumn) return;

    const updatePreviewSize = () => {
      const availableWidth = cameraColumn.clientWidth;
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
      const maxHeight = viewportHeight * 0.68;
      if (!availableWidth || !maxHeight) return;
      const liveSize = fitAspectRatio(availableWidth, maxHeight, photoAspectRatio);
      const resultSize = fitAspectRatio(availableWidth, maxHeight, printAspectRatio);
      setLivePreviewSize((previous) =>
        previous?.width === liveSize.width && previous.height === liveSize.height ? previous : liveSize,
      );
      setResultPreviewSize((previous) =>
        previous?.width === resultSize.width && previous.height === resultSize.height ? previous : resultSize,
      );
    };

    const observer = new ResizeObserver(updatePreviewSize);
    observer.observe(cameraColumn);
    window.visualViewport?.addEventListener("resize", updatePreviewSize);
    window.addEventListener("resize", updatePreviewSize);
    updatePreviewSize();
    return () => {
      observer.disconnect();
      window.visualViewport?.removeEventListener("resize", updatePreviewSize);
      window.removeEventListener("resize", updatePreviewSize);
    };
  }, [photoAspectRatio, printAspectRatio]);

  useEffect(() => {
    const stored = window.localStorage.getItem("nex-vora-preferences");
    if (stored) {
      const saved = JSON.parse(stored) as {
        filter?: FilterId;
        frameId?: FrameId;
        settings?: Partial<FilterSettings>;
      };
      if (saved.filter && FILTERS.some((item) => item.id === saved.filter)) setFilter(saved.filter);
      if (saved.frameId && FRAMES.some((item) => item.id === saved.frameId)) {
        setFrameId(saved.frameId);
        const savedFrame = FRAMES.find((item) => item.id === saved.frameId);
        if (savedFrame?.photoCounts) setPhotoCount(savedFrame.photoCounts[0]);
      }
      if (saved.settings) setSettings({ ...DEFAULT_SETTINGS, ...saved.settings });
    }
    setPreferencesLoaded(true);
  }, []);

  useEffect(() => {
    if (!preferencesLoaded) return;
    window.localStorage.setItem("nex-vora-preferences", JSON.stringify({ filter, frameId, settings }));
  }, [filter, frameId, settings, preferencesLoaded]);

  useEffect(() => {
    const video = videoRef.current;
    if (video && streamRef.current) {
      video.srcObject = streamRef.current;
      void video.play().catch(() => setCameraError("Kamera belum dapat diputar. Coba muat ulang halaman atau pilih kamera lain."));
    }
  }, [streamActive, showResult]);

  useEffect(() => {
    if (!showResult || !canvasRef.current || photos.length === 0) return;
    let cancelled = false;
    setCanvasReady(false);
    const loadedImages = photos.map((source) => new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Salah satu foto tidak dapat dibuka untuk ditampilkan."));
      image.src = source;
    }));
    void Promise.all(loadedImages)
      .then((images) => {
        if (!cancelled && canvasRef.current) {
          drawPhotobooth(canvasRef.current, images, selectedFrame, filter, settings);
          setCanvasReady(true);
        }
      })
      .catch((error: Error) => setDownloadError(error.message));
    return () => { cancelled = true; };
  }, [showResult, photos, selectedFrame, filter, settings]);

  const createQrDownload = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || !showResult) return;
    setQrState("uploading");
    setQrError("");
    try {
      const file = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Hasil foto tidak dapat disiapkan untuk QR."));
        }, "image/png");
      });
      if (file.size > 10 * 1024 * 1024) {
        throw new Error("File foto terlalu besar untuk membuat QR download.");
      }

      const uploadedPhoto = await uploadPresigned(`photos/${crypto.randomUUID()}.png`, file, {
        access: "private",
        contentType: "image/png",
        handleUploadUrl: "/api/photos/upload",
        multipart: file.size > 4_500_000,
      });
      const response = await fetch("/api/photos/link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pathname: uploadedPhoto.pathname }),
      });
      const result = (await response.json()) as { url?: string; expiresAt?: number; error?: string };
      if (!response.ok || !result.url || !result.expiresAt) {
        throw new Error(result.error || "QR download gagal dibuat. Silakan coba kembali.");
      }

      const qrImage = await QRCode.toDataURL(result.url, {
        width: 200,
        margin: 1,
        errorCorrectionLevel: "M",
        color: { dark: "#252126", light: "#fffdfa" },
      });
      setQrData(qrImage);
      setQrExpiresAt(result.expiresAt);
      setQrCompositionRevision(compositionRevision);
      setQrState("ready");
    } catch (error) {
      setQrState("error");
      const message = error instanceof Error ? error.message : "";
      if (message.includes("Failed to retrieve the client token") || message.includes("Failed to retrieve the presigned URL")) {
        setQrError("Deployment belum mendapat URL upload dari Vercel Blob. Pastikan private Blob store terhubung ke environment Production, lalu redeploy branch main.");
      } else {
        setQrError(message || "QR download gagal dibuat. Silakan coba kembali.");
      }
    }
  }, [compositionRevision, showResult]);

  useEffect(() => {
    if (showResult && canvasReady && !qrAutoStartedRef.current) {
      qrAutoStartedRef.current = true;
      void createQrDownload();
    }
  }, [canvasReady, createQrDownload, showResult]);

  const stopCamera = useCallback(() => {
    if (countdownRef.current) {
      clearInterval(countdownRef.current);
      countdownRef.current = null;
    }
    setCountdown(null);
    setIsCapturing(false);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStreamActive(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) streamRef.current.getTracks().forEach((track) => track.stop());
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, []);

  const refreshCameraOptions = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const devices = await navigator.mediaDevices.enumerateDevices();
    const cameras = devices
      .filter((device) => device.kind === "videoinput")
      .map((device, index) => ({ deviceId: device.deviceId, label: device.label || `Camera ${index + 1}` }));
    setCameraOptions(cameras);
    if (cameraId && !cameras.some((camera) => camera.deviceId === cameraId)) setCameraId("");
  }, [cameraId]);

  const startCamera = useCallback(async (requestedId = cameraId, requestedFacing = facingMode) => {
    setCameraError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Browser ini tidak mendukung kamera. Buka situs menggunakan Chrome, Safari, atau browser modern melalui HTTPS.");
      return;
    }
    stopCamera();
    try {
      const videoConstraints: MediaTrackConstraints = requestedId
        ? { deviceId: { exact: requestedId } }
        : { facingMode: { ideal: requestedFacing }, width: { ideal: 1920 }, height: { ideal: 1080 } };
      const nextStream = await navigator.mediaDevices.getUserMedia({ audio: false, video: videoConstraints });
      streamRef.current = nextStream;
      setStreamActive(true);
      await refreshCameraOptions();
    } catch (error) {
      const name = error instanceof DOMException ? error.name : "";
      if (name === "NotAllowedError" || name === "SecurityError") {
        setCameraError("Izin kamera belum diberikan. Izinkan kamera di pengaturan situs/browser, lalu tekan “Coba lagi”.");
      } else if (name === "NotFoundError" || name === "DevicesNotFoundError") {
        setCameraError("Kamera tidak ditemukan. Sambungkan kamera atau gunakan perangkat yang memiliki webcam.");
      } else if (name === "NotReadableError" || name === "TrackStartError") {
        setCameraError("Kamera sedang digunakan aplikasi lain. Tutup aplikasi tersebut, lalu coba lagi.");
      } else {
        setCameraError("Kamera tidak dapat dibuka. Pastikan halaman menggunakan HTTPS atau localhost dan kamera tersedia.");
      }
    }
  }, [cameraId, facingMode, refreshCameraOptions, stopCamera]);

  const captureNow = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || video.videoWidth === 0 || video.videoHeight === 0) {
      setCameraError("Kamera belum siap. Tunggu sebentar, lalu ambil foto kembali.");
      setIsCapturing(false);
      return;
    }
    const preview = video.parentElement?.getBoundingClientRect();
    const previewRatio = preview && preview.width > 0 && preview.height > 0
      ? preview.width / preview.height
      : video.videoWidth / video.videoHeight;
    const videoRatio = video.videoWidth / video.videoHeight;
    let sourceX = 0;
    let sourceY = 0;
    let sourceWidth = video.videoWidth;
    let sourceHeight = video.videoHeight;
    if (videoRatio > previewRatio) {
      sourceWidth = video.videoHeight * previewRatio;
      sourceX = (video.videoWidth - sourceWidth) / 2;
    } else {
      sourceHeight = video.videoWidth / previewRatio;
      sourceY = (video.videoHeight - sourceHeight) / 2;
    }
    const captureCanvas = document.createElement("canvas");
    captureCanvas.width = Math.max(1, Math.round(sourceWidth));
    captureCanvas.height = Math.max(1, Math.round(sourceHeight));
    const context = captureCanvas.getContext("2d");
    if (!context) {
      setCameraError("Browser tidak dapat memproses foto. Coba gunakan browser modern.");
      setIsCapturing(false);
      return;
    }
    if (facingMode === "user") {
      context.translate(captureCanvas.width, 0);
      context.scale(-1, 1);
    }
    context.drawImage(
      video,
      sourceX,
      sourceY,
      sourceWidth,
      sourceHeight,
      0,
      0,
      captureCanvas.width,
      captureCanvas.height,
    );
    const photo = captureCanvas.toDataURL("image/jpeg", 0.94);
    setFlash(true);
    window.setTimeout(() => setFlash(false), 180);
    setCameraError("");
    setIsCapturing(false);
    setCountdown(null);

    if (retakeIndex !== null) {
      setPhotos((previous) => previous.map((item, index) => index === retakeIndex ? photo : item));
      setRetakeIndex(null);
      setCompositionRevision((revision) => revision + 1);
      qrAutoStartedRef.current = false;
      setShowResult(true);
      stopCamera();
      return;
    }
    const nextPhotos = [...photos, photo];
    setPhotos(nextPhotos);
    setCompositionRevision((revision) => revision + 1);
    if (nextPhotos.length >= photoCount) {
      qrAutoStartedRef.current = false;
      setShowResult(true);
      stopCamera();
    }
  }, [facingMode, photoCount, photos, retakeIndex, stopCamera]);

  const beginCountdown = () => {
    if (!streamActive || isCapturing) return;
    setCameraError("");
    setIsCapturing(true);
    setCountdown(3);
    let remaining = 3;
    countdownRef.current = setInterval(() => {
      remaining -= 1;
      if (remaining === 0) {
        if (countdownRef.current) clearInterval(countdownRef.current);
        countdownRef.current = null;
        captureNow();
      } else {
        setCountdown(remaining);
      }
    }, 850);
  };

  const beginRetake = (index: number) => {
    setRetakeIndex(index);
    setShowResult(false);
    setShareNotice("");
    void startCamera();
  };

  const retakeAll = () => {
    setPhotos([]);
    setShowResult(false);
    setRetakeIndex(null);
    setShareNotice("");
    setCanvasReady(false);
    setQrState("idle");
    setQrData("");
    setQrExpiresAt(null);
    setQrCompositionRevision(null);
    setQrError("");
    qrAutoStartedRef.current = false;
    void startCamera();
  };

  const restartSession = () => {
    setPhotos([]);
    setShowResult(false);
    setRetakeIndex(null);
    setShareNotice("");
    setCameraError("");
    setCanvasReady(false);
    setQrState("idle");
    setQrData("");
    setQrExpiresAt(null);
    setQrCompositionRevision(null);
    setQrError("");
    qrAutoStartedRef.current = false;
  };

  const updateSetting = (key: keyof FilterSettings, event: ChangeEvent<HTMLInputElement>) => {
    setSettings((current) => ({ ...current, [key]: Number(event.target.value) }));
    setCompositionRevision((revision) => revision + 1);
    setShareNotice("");
  };

  const changeFilter = (nextFilter: FilterId) => {
    setFilter(nextFilter);
    setCompositionRevision((revision) => revision + 1);
    setShareNotice("");
  };

  const changeFrame = (nextFrame: FrameId) => {
    setFrameId(nextFrame);
    const nextFrameConfig = FRAMES.find((frame) => frame.id === nextFrame);
    if (!photos.length && nextFrameConfig?.photoCounts) setPhotoCount(nextFrameConfig.photoCounts[0]);
    setCompositionRevision((revision) => revision + 1);
    setShareNotice("");
  };

  const downloadPhoto = async () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      setDownloadError("Hasil foto belum siap. Tunggu hingga preview selesai dimuat.");
      return;
    }
    setExporting(true);
    setDownloadError("");
    try {
      savePng(await canvasToPng(canvas), getPhotoFileName());
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : "File PNG tidak dapat dibuat. Coba unduh kembali.");
    } finally {
      setExporting(false);
    }
  };

  const sharePhoto = async () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      setDownloadError("Hasil foto belum siap. Tunggu hingga preview selesai dimuat.");
      return;
    }
    setExporting(true);
    setDownloadError("");
    setShareNotice("");
    try {
      const fileName = getPhotoFileName();
      const file = new File([await canvasToPng(canvas)], fileName, { type: "image/png" });
      if (typeof navigator.share === "function" && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: "Cekrekin Photobooth by Hilmy",
          text: "My Cekrekin Photobooth photo",
        });
        setShareNotice("Photo is ready to share.");
      } else {
        savePng(file, fileName);
        setShareNotice("Direct sharing is unavailable here, so the PNG was downloaded. Share it from your device.");
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setDownloadError(error instanceof Error ? error.message : "Foto tidak dapat dibagikan. Coba unduh PNG.");
    } finally {
      setExporting(false);
    }
  };

  const switchCamera = () => {
    const nextFacing = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextFacing);
    setCameraId("");
    if (streamActive) {
      void startCamera("", nextFacing);
    }
  };

  return (
    <main className="studio-page">
      <header className="studio-header">
        <Link href="/" className="studio-back"><ArrowLeft size={17} /><span>Back to home</span></Link>
        <Link href="/" className="brand-lockup" aria-label="Cekrekin Photobooth by Hilmy"><NextImage className="brand-logo" src="/cekrekin-logo.png" alt="Cekrekin Photobooth by Hilmy" width={52} height={52} /><span className="brand-name">Cekrekin Photobooth<small>by Hilmy</small></span></Link>
        <span className="studio-tagline">Cekrekin Make moment everywhere</span>
      </header>

      <div className="studio-title-row">
        <div><p className="eyebrow">YOUR VERY OWN LITTLE PHOTO STUDIO</p><h1>{showResult ? "A moment to keep." : "Let's make a memory."}</h1></div>
        <div className="privacy-chip"><span /> QR link expires in 24 hours</div>
      </div>

      <div className={`studio-layout ${showResult ? "is-result" : ""}`}>
        <aside className="studio-panel settings-panel">
          <div className="panel-title"><span className="panel-index">01</span><div><h2>Make it yours</h2><p>Your photo, your feeling.</p></div><SlidersHorizontal size={17} /></div>

          <section className="control-section">
            <div className="control-label"><span>SESSION</span><span>{photoCount} {photoCount === 1 ? "FRAME" : "FRAMES"}</span></div>
            <div className="count-options" role="group" aria-label="Number of photos">
              {PHOTO_COUNTS.map((number) => <button key={number} className={photoCount === number ? "count-option selected" : "count-option"} onClick={() => { setPhotoCount(number); setPhotos([]); setShowResult(false); setRetakeIndex(null); }} aria-pressed={photoCount === number} disabled={photos.length > 0 || isCapturing || showResult || Boolean(selectedFrame.photoCounts && !selectedFrame.photoCounts.includes(number))}><strong>{number}</strong><span>{number === 1 ? "photo" : "photos"}</span></button>)}
            </div>
          </section>

          <section className="control-section">
            <div className="control-label"><span>FILM LOOK</span><span className="control-hint">LIVE PREVIEW</span></div>
            <div className="filter-grid">
              {FILTERS.map((item, index) => <button key={item.id} className={`filter-chip ${filter === item.id ? "selected" : ""} filter-swatch-${item.id}`} onClick={() => changeFilter(item.id)} aria-pressed={filter === item.id}>
                <span className="filter-chip-number">{String(index + 1).padStart(2, "0")}</span><span className="filter-chip-copy"><strong>{item.name}</strong><small>{item.note}</small></span>{filter === item.id && <Check size={14} />}
              </button>)}
            </div>
          </section>

          <details className="manual-settings">
            <summary><span><SlidersHorizontal size={15} /> Fine tune</span><ChevronDown size={15} /></summary>
            <div className="slider-stack">
              <RangeControl label="Brightness" value={settings.brightness} min={60} max={140} display={`${settings.brightness}%`} onChange={(event) => updateSetting("brightness", event)} />
              <RangeControl label="Contrast" value={settings.contrast} min={60} max={150} display={`${settings.contrast}%`} onChange={(event) => updateSetting("contrast", event)} />
              <RangeControl label="Saturation" value={settings.saturation} min={0} max={160} display={`${settings.saturation}%`} onChange={(event) => updateSetting("saturation", event)} />
              <RangeControl label="Temperature" value={settings.temperature} min={-60} max={60} display={settings.temperature === 0 ? "Neutral" : settings.temperature > 0 ? `${settings.temperature} warm` : `${Math.abs(settings.temperature)} cool`} onChange={(event) => updateSetting("temperature", event)} />
              <RangeControl label="Film grain" value={settings.grain} min={0} max={60} display={`${settings.grain}%`} onChange={(event) => updateSetting("grain", event)} />
            </div>
            <button className="reset-settings" onClick={() => { setSettings(DEFAULT_SETTINGS); setCompositionRevision((revision) => revision + 1); }}>Reset adjustments</button>
          </details>

          <div className="privacy-note"><CircleHelp size={15} /><p>Foto tetap di browser sampai sesi selesai. Untuk membuat QR, hasil akan diunggah ke penyimpanan privat dan tautannya berlaku 24 jam.</p></div>
        </aside>

        <section className="camera-column" ref={cameraColumnRef}>
          <div className={`camera-card ${showResult ? "result-camera-card" : ""}`}>
            <div className="camera-card-top"><div className="camera-live"><span className={streamActive ? "live-dot active" : "live-dot"} />{showResult ? "YOUR PRINT" : streamActive ? "LIVE PREVIEW" : "CAMERA PREVIEW"}</div><span className="camera-ratio">{showResult ? printAspectLabel : streamActive ? formatAspectRatio(photoAspectRatio) : "4:3"} <span>·</span> CEKREKIN</span></div>
            <div
              className={`viewfinder ${showResult ? "show-result" : ""} ${selectedFrame.kind.startsWith("heart-") && !showResult ? "heart-preview" : ""}`}
              style={showResult
                ? resultPreviewSize
                  ? {
                    aspectRatio: String(printAspectRatio),
                    width: `${resultPreviewSize.width}px`,
                    height: `${resultPreviewSize.height}px`,
                    marginInline: "auto",
                  }
                  : { aspectRatio: String(printAspectRatio) }
                : streamActive && livePreviewSize
                  ? {
                    aspectRatio: String(photoAspectRatio),
                    width: `${livePreviewSize.width}px`,
                    height: `${livePreviewSize.height}px`,
                    marginInline: "auto",
                  }
                  : { aspectRatio: "4 / 3" }}
            >
              <video ref={videoRef} className="camera-video" playsInline muted autoPlay style={{ filter: cssFilter || "none", transform: facingMode === "user" ? "scaleX(-1)" : undefined, visibility: showResult ? "hidden" : undefined }} />
              {!streamActive && !showResult && <div className="camera-empty"><div className="empty-icon"><Camera size={24} /></div><h3>Your little studio is ready.</h3><p>Allow camera access to see yourself in the frame.</p><button className="button-primary camera-start" onClick={() => void startCamera()}><Camera size={16} /> START CAMERA</button><small>Camera access is only used for this session.</small></div>}
              {showResult && <div className="result-canvas-wrap"><canvas ref={canvasRef} className="result-canvas" /></div>}
              {!showResult && streamActive && <div className="viewfinder-decoration"><span className="view-corner top-left" /><span className="view-corner top-right" /><span className="view-corner bottom-left" /><span className="view-corner bottom-right" /></div>}
              {temperatureColor && !showResult && streamActive && <div className="temperature-overlay" style={{ backgroundColor: temperatureColor }} />}
              {!showResult && streamActive && (settings.grain > 0 || filter === "grain" || filter === "analog") && <div className="grain-overlay" style={{ opacity: Math.min(Math.max(settings.grain / 100, filter === "grain" ? 0.18 : filter === "analog" ? 0.12 : 0), 0.55) }} />}
              {countdown !== null && <div className="countdown-overlay" key={countdown}><span>{countdown}</span><small>GET READY</small></div>}
              {flash && <div className="shutter-flash" />}
            </div>
            <div className="camera-controls">
              {showResult ? <><div className="result-count"><Check size={15} /> {photos.length} {photos.length === 1 ? "shot" : "shots"} ready</div><button className="button-secondary" onClick={retakeAll}><RotateCcw size={15} /> Retake set</button><button className="button-secondary share-button" onClick={() => void sharePhoto()} disabled={exporting} aria-label="Share photo" title="Share photo"><Share2 size={15} /><span>SHARE</span></button><button className="button-primary download-button" onClick={() => void downloadPhoto()} disabled={exporting}>{exporting ? <LoaderCircle className="spin" size={16} /> : <Download size={16} />}{exporting ? "PREPARING…" : "DOWNLOAD PNG"}</button></> :
                <><div className="capture-progress">{Array.from({ length: photoCount }, (_, index) => <span key={index} className={index < photos.length ? "progress-shot done" : "progress-shot"}>{index < photos.length ? <Check size={11} /> : index + 1}</span>)}<span className="progress-caption">{retakeIndex !== null ? `RETAKE PHOTO ${retakeIndex + 1}` : `${photos.length} OF ${photoCount} CAPTURED`}</span></div><button className="button-secondary stop-button" onClick={() => { stopCamera(); setCameraError(""); }} disabled={!streamActive}><StopCircle size={16} /> Stop</button><button className="capture-button" onClick={beginCountdown} disabled={!streamActive || isCapturing} aria-label="Take photo"><span><Camera size={22} /></span></button></>}
            </div>
            {showResult && shareNotice && <p className="share-notice" role="status">{shareNotice}</p>}
            {showResult && <div className="qr-download-panel">
              <div className="qr-panel-icon"><QrCode size={18} /></div>
              <div className="qr-panel-copy"><strong>Download on your phone</strong><span>Scan this QR to save your finished print. It expires in 24 hours.</span></div>
              {qrState === "uploading" && <div className="qr-pending"><LoaderCircle className="spin" size={17} /><span>Making QR…</span></div>}
              {qrState === "ready" && qrData && <div className="qr-result"><NextImage src={qrData} alt="Scan to download your Cekrekin Photobooth photo" width={104} height={104} unoptimized /><span>{qrExpiresAt && qrExpiresAt <= Date.now() ? "QR expired" : qrCompositionRevision !== compositionRevision ? "Photo changed — refresh QR" : "Scan with your phone"}<small>{qrExpiresAt && `Until ${new Date(qrExpiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}</small></span></div>}
              {(qrState === "error" || (qrState === "ready" && (qrCompositionRevision !== compositionRevision || (qrExpiresAt !== null && qrExpiresAt <= Date.now())))) && <button className="button-secondary qr-retry" onClick={() => void createQrDownload()}>{qrState === "error" ? "Try again" : "Update QR"}</button>}
              {qrState === "error" && <p className="qr-error">{qrError}</p>}
            </div>}
            {cameraError && <div className="inline-error"><X size={15} /><p>{cameraError}</p>{!streamActive && <button onClick={() => void startCamera()}>Coba lagi</button>}</div>}
            {downloadError && <div className="inline-error"><X size={15} /><p>{downloadError}</p><button onClick={() => setDownloadError("")}>Tutup</button></div>}
            {!showResult && <div className="camera-card-footer"><Timer size={14} /><span>A 3-second countdown makes every shot a little more intentional.</span></div>}
          </div>
          <div className="camera-toolbar">
            <div className="device-select-wrap"><Camera size={15} /><select aria-label="Select camera" value={cameraId} onChange={(event) => { setCameraId(event.target.value); if (streamActive) void startCamera(event.target.value); }} disabled={!cameraOptions.length}><option value="">Default camera</option>{cameraOptions.map((option) => <option key={option.deviceId} value={option.deviceId}>{option.label}</option>)}</select><ChevronDown size={13} /></div>
            <button className="tool-button" onClick={switchCamera} aria-label="Switch front and back camera"><SwitchCamera size={15} /><span>Flip camera</span></button>
            {streamActive && <button className="tool-button" onClick={() => { stopCamera(); setCameraError(""); }}><StopCircle size={15} /><span>Stop camera</span></button>}
            {showResult && <button className="tool-button" onClick={restartSession}><RotateCcw size={15} /><span>New session</span></button>}
          </div>
        </section>

        <aside className="studio-panel frames-panel">
          <div className="panel-title"><span className="panel-index">02</span><div><h2>Pick a frame</h2><p>A little border, a big feeling.</p></div><Sparkles size={17} /></div>
          <div className="frame-list">
            {FRAMES.map((frame, index) => <button key={frame.id} className={`frame-choice ${frameId === frame.id ? "selected" : ""}`} onClick={() => changeFrame(frame.id)} aria-pressed={frameId === frame.id} disabled={photos.length > 0 && Boolean(frame.photoCounts && !frame.photoCounts.includes(photoCount))}>
              <FrameMiniature kind={frame.kind} index={index} />
              <span className="frame-choice-copy"><strong>{frame.name}</strong><small>{frame.category ? `${frame.category} · ` : ""}{frame.description}</small></span>
              <span className="frame-selected">{frameId === frame.id && <Check size={13} />}</span>
            </button>)}
          </div>
          {showResult ? <div className="result-tools"><p className="control-label">TWEAK YOUR MOMENTS</p><p className="retake-help">Retake one frame, or start all over again. Your filter and frame stay selected.</p>{photos.map((_, index) => <button key={index} className="retake-row" onClick={() => beginRetake(index)}><span className="retake-thumb">{String(index + 1).padStart(2, "0")}</span><span>Retake photo {index + 1}</span><RotateCcw size={14} /></button>)}<button className="retake-all" onClick={retakeAll}><RotateCcw size={15} /> Retake all photos</button></div> :
            <div className="frame-tip"><Sparkles size={15} /><span>{selectedFrame.kind === "heart-ny" ? "One portrait fills a bold pixel heart for the I ♥ BKS print." : selectedFrame.kind === "heart-mood" ? "Three or four portraits fill their own pixel-heart windows." : "The portrait print keeps the full camera preview without extra cropping."}</span></div>}
          <div className="selected-frame-note"><span>SELECTED PRINT</span><strong>{selectedFrame.name}</strong><small>High-res PNG · {printDimensions.width} × {printDimensions.height} · 2 × 6 in</small></div>
        </aside>
      </div>
      <footer className="studio-footer"><span>© <DeviceDate format="year" /> CEKREKIN PHOTOBOOTH BY HILMY</span><span>CEKREKIN MAKE MOMENT EVERYWHERE</span></footer>
    </main>
  );
}

function RangeControl({ label, value, min, max, display, onChange }: {
  label: string;
  value: number;
  min: number;
  max: number;
  display: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  return <label className="range-control"><span>{label}</span><input type="range" min={min} max={max} value={value} onChange={onChange} /><small>{display}</small></label>;
}

function FrameMiniature({ kind, index }: { kind: string; index: number }) {
  if (kind === "heart-ny") {
    return <span className="frame-miniature miniature-heart miniature-heart-ny" aria-hidden="true"><b>CK</b><i /><strong>BKS</strong></span>;
  }
  if (kind === "heart-mood") {
    return <span className="frame-miniature miniature-heart miniature-heart-mood" aria-hidden="true"><i /><i /><i /><b>CK</b></span>;
  }
  return <span className={`frame-miniature miniature-${kind}`} aria-hidden="true"><i /><i /><i /><b>{kind === "ticket" ? <Plane size={7} /> : index === 4 ? "35" : "CK"}</b></span>;
}

function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

function formatAspectRatio(ratio: number): string {
  return ratio >= 1
    ? `${ratio.toFixed(1)}:1`
    : `1:${(1 / ratio).toFixed(1)}`;
}

function fitAspectRatio(maxWidth: number, maxHeight: number, aspectRatio: number): { width: number; height: number } {
  const height = Math.min(maxWidth / aspectRatio, maxHeight);
  return { width: height * aspectRatio, height };
}

function getPhotoFileName(): string {
  const now = new Date();
  const stamp = `${now.getFullYear()}${twoDigits(now.getMonth() + 1)}${twoDigits(now.getDate())}_${twoDigits(now.getHours())}${twoDigits(now.getMinutes())}${twoDigits(now.getSeconds())}`;
  return `CEKREKIN_PHOTOBOOTH_BY_HILMY_${stamp}.png`;
}

function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("File PNG tidak dapat dibuat. Coba kembali."));
    }, "image/png");
  });
}

function savePng(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
