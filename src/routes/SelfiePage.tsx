import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageFrame } from "../components/layout/AppShell";
import { detectDescriptors, FACE_MODEL_VERSION } from "../lib/face-model";
import { memberService } from "../services/member-service";

export function SelfiePage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [consented, setConsented] = useState(false);
  const [cameraStarted, setCameraStarted] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function startCamera() {
    setError(null);
    setMessage("");
    if (!consented) {
      setError("You must accept the face-processing consent before using the camera.");
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera access is not supported by this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraStarted(true);
    } catch {
      setError("Camera permission was denied or the camera is unavailable.");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraStarted(false);
  }

  async function capture() {
    if (!eventId || !videoRef.current) return;
    setProcessing(true);
    setError(null);
    setMessage("");
    const video = videoRef.current;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context) {
      setError("The browser could not capture a camera frame.");
      setProcessing(false);
      return;
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    try {
      const descriptors = await detectDescriptors(canvas);
      if (descriptors.length === 0) {
        setError("No usable face was detected. Move closer and try again.");
        return;
      }
      if (descriptors.length > 1) {
        setError("More than one face was detected. Use a clear single-person frame.");
        return;
      }
      await memberService.registerSelfie(
        eventId,
        descriptors[0],
        FACE_MODEL_VERSION,
      );
      stopCamera();
      setMessage("Selfie registered.");
      navigate(`/events/${eventId}/my-photos`, { replace: true });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The selfie could not be processed.",
      );
    } finally {
      setProcessing(false);
    }
  }

  async function deleteFaceData() {
    if (!eventId) return;
    if (!window.confirm("Delete your face data for this event?")) return;
    await memberService.deleteSelfie(eventId);
    stopCamera();
    setMessage("Face data deleted.");
  }

  return (
    <PageFrame
      title="Register a selfie"
      description="The live camera image stays in this browser and is not uploaded."
    >
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <section className="rounded-xl border border-border bg-surface p-6">
          <label className="flex min-h-11 items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={consented}
              onChange={(event) => setConsented(event.target.checked)}
              className="mt-1"
            />
            <span>
              I consent to creating a face descriptor from a live selfie for photo matching
              in this event. The selfie image itself will not be uploaded or stored.
            </span>
          </label>

          <div className="mt-6 overflow-hidden rounded-lg bg-surface-muted">
            <video
              ref={videoRef}
              muted
              playsInline
              className="aspect-video w-full object-cover"
            />
          </div>

          {error ? <p className="mt-4 text-sm text-danger" role="alert">{error}</p> : null}
          {message ? <p className="mt-4 text-sm text-success" role="status">{message}</p> : null}

          <div className="mt-4 flex flex-wrap gap-3">
            {!cameraStarted ? (
              <button
                type="button"
                onClick={() => void startCamera()}
                className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground"
              >
                Continue to camera
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => void capture()}
                  className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground disabled:opacity-60"
                >
                  {processing ? "Processing..." : "Capture selfie"}
                </button>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="min-h-11 rounded-md border border-border px-4 text-sm"
                >
                  Cancel
                </button>
              </>
            )}
          </div>
        </section>
        <aside className="rounded-xl border border-border bg-surface p-6">
          <h2 className="font-semibold">Face data</h2>
          <p className="mt-2 text-sm text-text-secondary">
            Deleting your face data removes matching access but does not delete event photographs.
          </p>
          <button
            type="button"
            onClick={() => void deleteFaceData()}
            className="mt-4 min-h-11 rounded-md border border-danger px-4 text-sm font-medium text-danger"
          >
            Delete my face data
          </button>
        </aside>
      </div>
    </PageFrame>
  );
}
