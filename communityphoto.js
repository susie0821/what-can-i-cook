// 📷 Photos on Community posts (Shuchen's idea): take one or choose one in the share form. A phone
// opens its own camera; a computer shows its webcam in the form. The photo is shrunk and saved
// in this browser with the post. Loaded after community.js and myrecipes.js (shrinkPhoto).

const POST_PHOTO_START = "data:image/";
const postPhotoInput = document.getElementById("community-photo-input");
const postPhotoTake = document.getElementById("community-photo-take");
const postPhotoPreview = document.getElementById("community-photo-preview");
const postPhotoRemove = document.getElementById("community-photo-remove");
const postPhotoMessage = document.getElementById("community-photo-message");
const postCamera = document.getElementById("community-camera");
const postCameraVideo = document.getElementById("community-camera-video");
const postSubmit = communityForm.querySelector("button[type=submit]");

// The photo that will go with the post, as a small JPEG data URL, or null.
let postPhoto = null;
let cameraStream = null;
// Goes up whenever the camera is opened or closed or the photo changes, so a slow answer to an
// earlier request (the permission question, reading a big file) is dropped.
let photoRequest = 0;

function showPostPhoto(photo) {
  postPhoto = photo;
  postPhotoPreview.hidden = !photo;
  postPhotoRemove.hidden = !photo;
  if (photo) {
    postPhotoPreview.src = photo;
  } else {
    postPhotoPreview.removeAttribute("src");
  }
}

async function usePostPhoto(file) {
  const request = ++photoRequest;
  postPhotoMessage.textContent = "Getting your photo ready…";
  postSubmit.disabled = true;
  const photo = file.type.startsWith("image/") ? await shrinkPhoto(file) : null;
  if (request !== photoRequest) {
    return;
  }
  postSubmit.disabled = false;
  if (!photo) {
    postPhotoMessage.textContent = "That file isn't a photo this browser can read. Choose another one.";
    return;
  }
  postPhotoMessage.textContent = "";
  showPostPhoto(photo);
}

function stopPostCamera() {
  photoRequest += 1;
  postSubmit.disabled = false;
  cameraStream?.getTracks().forEach((track) => track.stop());
  cameraStream = null;
  postCameraVideo.srcObject = null;
  postCamera.hidden = true;
}

// Back to no photo, with the camera off.
function clearPostPhoto() {
  stopPostCamera();
  postPhotoInput.value = "";
  postPhotoMessage.textContent = "";
  showPostPhoto(null);
}

async function startPostCamera() {
  stopPostCamera();
  const request = photoRequest;
  postPhotoMessage.textContent = "Starting the camera… Your browser may ask for permission.";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    if (request !== photoRequest) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    cameraStream = stream;
    postCameraVideo.srcObject = stream;
    postCamera.hidden = false;
    postPhotoMessage.textContent = "";
    await postCameraVideo.play();
  } catch {
    if (request === photoRequest) {
      stopPostCamera();
      postPhotoMessage.textContent = "The camera couldn't be opened. Check that it's allowed and not in use, or choose a photo instead.";
    }
  }
}

function capturePostPhoto() {
  if (!postCameraVideo.videoWidth) {
    postPhotoMessage.textContent = "The camera isn't ready yet. Try again in a moment.";
    return;
  }
  const canvas = document.createElement("canvas");
  canvas.width = postCameraVideo.videoWidth;
  canvas.height = postCameraVideo.videoHeight;
  canvas.getContext("2d").drawImage(postCameraVideo, 0, 0);
  stopPostCamera();
  const request = photoRequest;
  canvas.toBlob((blob) => {
    if (blob && request === photoRequest) {
      usePostPhoto(blob);
    }
  }, "image/jpeg");
}

// A post's photo for its card, or null (saved data that isn't a picture is ignored).
function postPhotoImage(post, dishName) {
  if (typeof post.photo !== "string" || !post.photo.startsWith(POST_PHOTO_START)) {
    return null;
  }
  const image = el("img", "community-photo");
  image.src = post.photo;
  image.alt = `Photo of ${dishName}`;
  return image;
}

postPhotoTake.prepend(pixelIcon("camera"), " ");
// A phone's file picker can open its camera; a computer needs the webcam, if it has one.
const usesPhoneCamera = window.matchMedia("(pointer: coarse)").matches;
postPhotoTake.hidden = !usesPhoneCamera && !navigator.mediaDevices?.getUserMedia;
postPhotoTake.addEventListener("click", () => {
  if (usesPhoneCamera) {
    postPhotoInput.setAttribute("capture", "environment");
    postPhotoInput.click();
    postPhotoInput.removeAttribute("capture");
    return;
  }
  startPostCamera();
});

postPhotoInput.addEventListener("change", () => {
  const file = postPhotoInput.files[0];
  // So choosing the same file again still counts as a change.
  if (file) {
    stopPostCamera();
    usePostPhoto(file);
  }
  postPhotoInput.value = "";
});

document.getElementById("community-camera-capture").addEventListener("click", capturePostPhoto);
document.getElementById("community-camera-cancel").addEventListener("click", () => {
  stopPostCamera();
  postPhotoMessage.textContent = "";
});
postPhotoRemove.addEventListener("click", clearPostPhoto);
// The camera never stays on behind a closed panel.
communityDialog.addEventListener("close", () => {
  stopPostCamera();
  postPhotoMessage.textContent = "";
});
