export const FACE_MODEL_VERSION = "face-api-1.7.15-mobilenet";

let loadPromise: Promise<void> | null = null;
let faceApi: typeof import("@vladmandic/face-api") | null = null;

export function loadFaceModel() {
  if (!loadPromise) {
    loadPromise = import("@vladmandic/face-api").then(async (api) => {
      faceApi = api;
      await Promise.all([
        api.nets.tinyFaceDetector.loadFromUri("/models"),
        api.nets.faceLandmark68TinyNet.loadFromUri("/models"),
        api.nets.faceRecognitionNet.loadFromUri("/models"),
      ]);
    });
  }
  return loadPromise;
}

export async function detectDescriptors(
  source: HTMLCanvasElement | HTMLImageElement,
) {
  await loadFaceModel();
  if (!faceApi) {
    throw new Error("The face model could not be initialized.");
  }
  const faceapi = faceApi;
  const detections = await faceapi
    .detectAllFaces(source, new faceapi.TinyFaceDetectorOptions({
      inputSize: 416,
      scoreThreshold: 0.5,
    }))
    .withFaceLandmarks(true)
    .withFaceDescriptors();
  return detections
    .filter((detection) => detection.detection.box.width >= 64)
    .map((detection) => Array.from(detection.descriptor));
}
