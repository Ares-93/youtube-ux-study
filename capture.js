// A unique handle lets us verify the selected tab before starting MediaRecorder.
const captureHandle = crypto.randomUUID();
const clipLimit = 10 * 1024 * 1024;
let recorder, captureDone, clip, cutoff;
let captureMessage = '';
function prepareCapture(){
  try {
    navigator.mediaDevices.setCaptureHandleConfig({handle:captureHandle,permittedOrigins:[location.origin]});
    return typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices.getDisplayMedia;
  } catch {return false}
}
async function startCapture(){
  const stream = await navigator.mediaDevices.getDisplayMedia({
    video:{displaySurface:'browser',frameRate:{ideal:8,max:12},width:{ideal:960}},
    audio:false, preferCurrentTab:true, selfBrowserSurface:'include',
    monitorTypeSurfaces:'exclude',surfaceSwitching:'exclude',systemAudio:'exclude'
  });
  const release=()=>stream.getTracks().forEach(track=>track.stop());
  const track=stream.getVideoTracks()[0];
  try{
    if(track?.getSettings().displaySurface!=='browser'||track.getCaptureHandle?.()?.handle!==captureHandle)
      throw Error('Choose the tab showing this study, or continue without recording.');
    const type=['video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
    if(!type)throw Error('Recording is unavailable here. You can continue without it.');
    recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:350000});
    const chunks=[];let size=0;let failed=false;
    captureDone=new Promise(resolve=>{
      recorder.ondataavailable=e=>{
        size+=e.data.size;
        if(size<=clipLimit)chunks.push(e.data);
        else{failed=true;stopCapture()}
      };
      recorder.onerror=()=>{failed=true;stopCapture()};
      recorder.onstop=()=>{
        clearTimeout(cutoff);release();
        clip=!failed&&size?new Blob(chunks,{type:'video/webm'}):null;
        captureMessage=clip?'Tab recording ready.':'No recording was saved.';
        resolve();
      };
    });
    track.onended=stopCapture;
    recorder.start(1000);
    cutoff=setTimeout(stopCapture,120000);
  }catch(error){release();throw error}
}
function stopCapture(){if(recorder?.state==='recording')recorder.stop()}
window.addEventListener('pagehide',stopCapture);
function encodeClip(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result.split(',')[1]);
    reader.onerror=reject;reader.readAsDataURL(blob);
  });
}
