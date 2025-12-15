// Referencias a elementos del DOM
// Referencias a elementos del DOM
const $ = (selector) => document.querySelector(selector);
const linkMaps = $("#link-maps");
const permisoSpan = $("#permiso");
const latSpan = $("#lat");
const lngSpan = $("#lng");
const accSpan = $("#acc");

const mensajeP = $("#mensaje");

let watchId = null;
const btnVer = document.getElementById('verModal');
const openCameraBtn = document.getElementById('openCamera');
const switchCameraBtn = document.getElementById('switchCamera');
const cameraContainer = document.getElementById('cameraContainer');
const video = document.getElementById('video');
const takePhotoBtn = document.getElementById('takePhoto');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const photoGallery = document.getElementById('photoGallery');
const closeCameraBtn = document.getElementById('closeCamera'); // Nueva referencia

let stream = null;
let facingMode = 'environment'; // Inicialmente usar cámara trasera
// Mostrar estado inicial de permisos si está disponible
if ("permissions" in navigator && navigator.permissions.query) {
    navigator.permissions.query({ name: "geolocation" }).then((result) => {
        permisoSpan.textContent = result.state;
        result.onchange = () => {
            permisoSpan.textContent = result.state;
        };
    }).catch(() => {
        permisoSpan.textContent = "no disponible (permissions API)";
    });
} else {
    permisoSpan.textContent = "desconocido (sin Permissions API)";
}
// Función para formatear fecha/hora
function formatTimestamp(ts) {
    const date = new Date(ts);
    return date.toLocaleString();
}


// Función para verificar si hay múltiples cámaras
async function checkMultipleCameras() {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoDevices = devices.filter(device => device.kind === 'videoinput');
    switchCameraBtn.style.display = videoDevices.length > 1 ? 'block' : 'none';
}

async function openCamera() {
    try {
        await checkMultipleCameras();

        const constraints = {
            video: {
                facingMode: { ideal: facingMode },
                width: { ideal: 1280 },
                height: { ideal: 720 }
            }
        };

        if (stream) {
            stream.getTracks().forEach(track => track.stop());
        }

        stream = await navigator.mediaDevices.getUserMedia(constraints);
        video.srcObject = stream;

        cameraContainer.style.display = 'block';
        openCameraBtn.textContent = 'Cámara Abierta';
        openCameraBtn.disabled = true;
        closeCameraBtn.style.display = 'block'; // Mostrar botón de cerrar

        // Ajustar el tamaño del canvas al video
        video.onloadedmetadata = () => {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
        };

        console.log('Cámara abierta exitosamente');
    } catch (error) {
        console.error('Error al acceder a la cámara:', error);
        alert('No se pudo acceder a la cámara. Asegúrate de dar permisos.');
    }
}

function takePhoto() {
    if (!stream) {
        alert('Primero debes abrir la cámara');
        return;
    }

    // Dibujar el frame actual en el canvas
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convertir a imagen y agregar a la galería
    const imageUrl = canvas.toDataURL('image/jpeg');
    addPhotoToGallery(imageUrl);
   
}

// Opciones de la Geolocation API
const geoOptions = {
    enableHighAccuracy: true,  // Intentar usar GPS cuando sea posible
    timeout: 10000,            // Máximo 10s de espera
    maximumAge: 0              // No usar ubicaciones cacheadas
};
takePhotoBtn.addEventListener("click", () => {
    if (!("geolocation" in navigator)) {
        mensajeP.textContent = "Este navegador no soporta Geolocation API.";
        return;
    }

    mensajeP.textContent = "Obteniendo ubicación...";

    // Primero, obtener una sola posición
    navigator.geolocation.getCurrentPosition(onPositionSuccess, onPositionError, geoOptions);

    // Luego, iniciar seguimiento continuo
    if (watchId === null) {
        watchId = navigator.geolocation.watchPosition(onPositionSuccess, onPositionError, geoOptions);
       
        mensajeP.textContent = "Seguimiento de ubicación iniciado.";
    }
});

function addPhotoToGallery(imageUrl) {
    const img = document.createElement('img');
    img.src = imageUrl;
    img.alt = 'Foto capturada';
    photoGallery.insertBefore(img, photoGallery.firstChild); // Insertar al inicio
}

function closeCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
        video.srcObject = null;
        cameraContainer.style.display = 'none';
        openCameraBtn.textContent = 'Abrir Cámara';
        openCameraBtn.disabled = false;
        closeCameraBtn.style.display = 'none'; // Ocultar botón de cerrar
        console.log('Cámara cerrada');
    }
}






// Función para cambiar entre cámaras
async function switchCamera() {
    facingMode = facingMode === 'environment' ? 'user' : 'environment';
    await openCamera(); // Reabrir la cámara con la nueva configuración
}

// Event listeners
openCameraBtn.addEventListener('click', openCamera);
takePhotoBtn.addEventListener('click', takePhoto);
switchCameraBtn.addEventListener('click', switchCamera);
closeCameraBtn.addEventListener('click', closeCamera); // Nuevo listener

// Limpiar stream cuando el usuario cierra o navega fuera de la página
window.addEventListener('beforeunload', closeCamera);
// Función que maneja posición exitosa
function onPositionSuccess(position) {
    const { latitude, longitude, accuracy } = position.coords;

    latSpan.textContent = latitude.toFixed(6);
    lngSpan.textContent = longitude.toFixed(6);
    accSpan.textContent = accuracy.toFixed(2);
    timestampSpan.textContent = formatTimestamp(position.timestamp);

    mensajeP.textContent = "Ubicación actualizada correctamente.";

    // Mostrar link a mapas (Google Maps)
    const url = `https://www.google.com/maps?q=${latitude},${longitude}`;
    linkMaps.href = url;
    linkMaps.style.display = "inline-block";
}
// Registro básico del Service Worker (para PWA)
// Función que maneja errores de geolocalización
function onPositionError(error) {
    console.error(error);
    switch (error.code) {
        case error.PERMISSION_DENIED:
            mensajeP.textContent = "Permiso denegado. Revisa la configuración del navegador.";
            break;
        case error.POSITION_UNAVAILABLE:
            mensajeP.textContent = "La ubicación no está disponible.";
            break;
        case error.TIMEOUT:
            mensajeP.textContent = "La solicitud de ubicación tardó demasiado.";
            break;
        default:
            mensajeP.textContent = "Ocurrió un error al obtener la ubicación.";
    }
}
// Registro básico del Service Worker (para PWA)
if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js")
            .then(reg => console.log("Service Worker registrado:", reg.scope))
            .catch(err => console.error("Error al registrar SW:", err));
    });
}

btnVer.addEventListener('click', () => {
  // Mostrar el modal
  const modal = document.getElementById('myModal');
  modal.style.display = 'block';
  //mandar latitud y longitud al modal
  const latModal = document.getElementById('latModal');
  const lngModal = document.getElementById('lngModal');
  latModal.textContent = latSpan.textContent;
  lngModal.textContent = lngSpan.textContent;
  imageModal.src = canvas.toDataURL('image/jpeg');
  urlMapsModal.href = `https://www.google.com/maps?q=${latSpan.textContent},${lngSpan.textContent}`;
  // mandar imagen y url de la ubicación al modal
  const imageModal = document.getElementById('imgModal');
  const urlMapsModal= document.getElementById('link-maps');
});