// Build with @oai/artifact-tool and ffmpeg. Pass the media directory and output directory.
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Presentation, PresentationFile } from '@oai/artifact-tool';

const [media, out] = process.argv.slice(2);
if (!media || !out) throw new Error('Usage: node build-pipeline.mjs <media-directory> <output-directory>');
const ppt = Presentation.create({slideSize:{width:1080,height:540}});
const slide = ppt.slides.add();
slide.background.fill = '#FFFFFF';
const ink = '#152D37', quiet = '#405963', lineColor = '#506773';
const noLine = {fill:'none', width:0};

function rect(name,x,y,w,h,fill,stroke='none',sw=0) {
  return slide.shapes.add({name,geometry:'rect',position:{left:x,top:y,width:w,height:h},
    fill,line:{fill:stroke,width:sw}});
}
function text(name,s,x,y,w,h,size,color=ink,bold=false,align='left',face='Arial') {
  const t = slide.shapes.add({name,geometry:'textbox',position:{left:x,top:y,width:w,height:h},fill:'none',line:noLine});
  t.text = s;
  t.text.style = {typeface:face,fontSize:size,bold,color,alignment:align,verticalAlignment:'middle',wrap:'none',insets:0};
  return t;
}
function connect(a,b,fromSide,toSide,kind='straight',dashed=false) {
  slide.shapes.connect(a,b,{fromSide,toSide,kind,
    line:{width:2,fill:lineColor,style:dashed?'dashed':'solid'},tail:{type:'triangle',width:'med',length:'med'}});
}
function step(name,x,y,w,heading,detail,fill,outline) {
  const bg=rect(name,x,y,w,55,fill,outline,1.1);
  text(name+'-title',heading,x+13,y+5,w-26,23,20,ink,true);
  text(name+'-detail',detail,x+13,y+30,w-26,20,16,quiet);
  return bg;
}
function panel({y,letter,title,accent,tint,edge,phases,items,img,crop,outLabel,async}) {
  text(letter,letter,27,y+9,40,37,28,accent,true);
  text(title,title,77,y+8,970,40,30,ink,true);
  const x1=31,x2=390,x3=797,w1=293,w2=334,w3=251;
  for(const [i,x] of [x1,x2,x3].entries())
    text(title+'-stage-'+i,phases[i],x,y+59,Math.min(i===1?w2:w1,253),21,16,accent,true);
  const a=step(title+'-step-1',x1,y+88,w1,...items[0],tint,edge);
  const b=step(title+'-step-2',x1,y+178,w1,...items[1],tint,edge);
  const c=step(title+'-step-3',x2,y+88,w2,...items[2],'#F4F7F8','#B9C9CE');
  const d=step(title+'-step-4',x2,y+178,w2,...items[3],'#F4F7F8','#B9C9CE');
  connect(a,b,'bottom','top');
  connect(b,c,'right','left','elbow3',async);
  connect(c,d,'bottom','top');
  if (!async) {
    const start=rect('mask-feedback-source',655,y+177,1,1,'none');
    const end=rect('mask-feedback-target',655,y+143,1,1,'none');
    connect(start,end,'top','bottom');
    text('feedback-label','next frame',664,y+149,90,22,14,quiet);
  }
  const photo = execFileSync('ffmpeg',['-v','error','-ss','1.0','-i',path.join(media,img),'-vf','crop='+crop,'-frames:v','1','-f','image2pipe','-vcodec','png','pipe:1']);
  slide.images.add({name:title+'-photo',blob:new Uint8Array(photo),contentType:'image/png',alt:outLabel,fit:'contain',position:{left:x3,top:y+89,width:w3,height:143}});
  const endpoint=rect(title+'-output-anchor',x3-1,y+164,1,1,'none');
  connect(d,endpoint,'right','left','elbow3');
}
panel({y:0,letter:'(a)',title:'Referring video object segmentation',accent:'#086857',tint:'#E6F2ED',edge:'#9EBFB2',
  phases:['On command','For each following frame','Output  /  pixel mask'],
  items:[
    ['Qwen2.5-VL','Text or Whisper transcript + RGB'],
    ['Select the seed mask','Match box to YOLO-Seg candidates'],
    ['Warp the previous mask','Backward Farnebäck optical flow'],
    ['Select the current mask','Best box overlap, else retain the warp']],
  img:'rvos-demo.gif',crop:'270:154:140:68',outLabel:'Recorded brown cup with green RVOS mask',async:false});
rect('panel-divider',27,265,1024,1.5,'#B6C7CA');
panel({y:273,letter:'(b)',title:'Open-vocabulary object tracking',accent:'#2B5591',tint:'#E9EFF8',edge:'#A5BADA',
  phases:['Asynchronous detection','Frame-by-frame tracking','Output  /  bounding box'],
  items:[
    ['GroundingDINO','Fixed query + sampled RGB frame'],
    ['Return the top detection','Source frame ID, box and confidence'],
    ['Confirm or reinitialize KCF','Use buffered frames to catch up'],
    ['Update the target box','KCF between detector corrections']],
  img:'ovot-demo.gif',crop:'270:154:55:77',outLabel:'Recorded brown cup with yellow OVOT box',async:true});
slide.speakerNotes.text='Implementation at 97eb609: rvos/src/single_video.py, ovot/kcf_main.cpp and ovot/gdino_pipe_server.py. The green mask comes from the full-resolution RVOS comparison, video2_brown. The yellow box comes from ovot/demo_brown_cup_640p.mp4. Dashed connector denotes asynchronous detector feedback.';
await fs.mkdir(out,{recursive:true});
await (await PresentationFile.exportPptx(ppt)).save(path.join(out,'pipeline.pptx'));
