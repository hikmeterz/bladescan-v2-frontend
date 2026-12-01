import { sectionLabel } from '../lib/format.js';
// Catalog selection UI; the same plant/turbine relationship is checked by the API.
export function createInspectionOptions({form,button,message,request,isBusy}){
  const fields=['plant','turbine','blade','section'].map(name=>form.elements.namedItem(name));
  const [plant,turbine,blade,section]=fields;
  // Native camera video mode. Allowed combinations come from the API
  // (data.video.modes: resolution -> fps list, Active HDR allowed or not).
  const [resolution,fps,hdr]=['video_resolution','video_fps','video_hdr'].map(name=>form.elements.namedItem(name));
  const hint=form.querySelector('#video-hint');
  let catalog=null,loading=false,epoch=0;
  function fill(select,values,label){
    select.replaceChildren(new Option(label,''),...values.map(v=>new Option(v,v)));
    select.value='';
  }
  const mode=()=>catalog?.video.modes.find(m=>m.value===resolution.value);
  // Frame rates and HDR follow the chosen resolution; keep the fps if still allowed.
  function fillVideo(){
    const m=mode();if(!m)return;
    const keep=Number(fps.value);
    fps.replaceChildren(...m.fps.map(v=>new Option(v+' fps',v)));
    fps.value=String(m.fps.includes(keep)?keep:m.fps.includes(catalog.video.default.fps)?catalog.video.default.fps:m.fps[0]);
    if(!m.hdr)hdr.checked=false;
    hint.textContent=m.hdr?'':`Active HDR is not available at ${m.label}.`;
  }
  function sync(){
    const busy=isBusy();
    plant.disabled=busy||loading||!catalog;
    turbine.disabled=busy||loading||!catalog||!plant.value;
    blade.disabled=section.disabled=busy||loading||!catalog;
    resolution.disabled=fps.disabled=busy||loading||!catalog;
    hdr.disabled=busy||loading||!catalog||!mode()?.hdr;
    button.disabled=busy||loading||!catalog||!fields.every(f=>f.value);
  }
  plant.addEventListener('change',()=>{
    fill(turbine,catalog?.plants.find(p=>p.name===plant.value)?.turbines||[],'Select a turbine');
    sync();
  });
  for(const f of [turbine,blade,section,fps,hdr])f.addEventListener('change',sync);
  resolution.addEventListener('change',()=>{fillVideo();sync();});
  async function open(){
    const mine=++epoch;catalog=null;loading=true;
    fill(plant,[],'Loading plants…');fill(turbine,[],'Select a plant first');
    fill(blade,[],'Choose blade');fill(section,[],'Choose a section');
    resolution.replaceChildren();fps.replaceChildren();hdr.checked=false;hint.textContent='';
    message.textContent='Loading inspection options…';sync();
    try{
      const data=await request('/api/inspection-options');
      if(mine!==epoch)return;
      if(!Array.isArray(data.plants)||!data.plants.length||!Array.isArray(data.blades)||!Array.isArray(data.sections))throw Error('Inspection options could not be loaded.');
      if(!Array.isArray(data.video?.modes)||!data.video.modes.length||!data.video.default)throw Error('Video options could not be loaded.');
      catalog=data;fill(plant,data.plants.map(p=>p.name),'Select a plant');
      fill(blade,data.blades,'Choose blade');fill(section,data.sections,'Choose a section');for(const o of section.options)if(o.value)o.textContent=sectionLabel(o.value);
      // Every new inspection starts from the default video mode.
      resolution.replaceChildren(...data.video.modes.map(m=>new Option(m.label,m.value)));
      resolution.value=data.video.default.resolution;fps.value='';fillVideo();hdr.checked=!!data.video.default.hdr&&!!mode()?.hdr;
      message.textContent='';
    }catch(e){if(mine===epoch)message.textContent=e.message+' Close and reopen this form to retry.';}
    finally{if(mine===epoch){loading=false;sync();}}
  }
  function valid(){
    const m=mode();
    return !!catalog && !loading && fields.every(f=>f.value) &&
      !!catalog.plants.find(p=>p.name===plant.value)?.turbines.includes(turbine.value) &&
      catalog.blades.includes(blade.value)&&catalog.sections.includes(section.value) &&
      !!m && m.fps.includes(Number(fps.value)) && (!hdr.checked||m.hdr);
  }
  // Typed values for the API (form data would send strings and omit HDR when off).
  function video(){
    return {video_resolution:resolution.value,video_fps:Number(fps.value),video_hdr:hdr.checked};
  }
  return {open,sync,valid,video};
}
