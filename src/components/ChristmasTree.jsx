import { useEffect, useRef, useState } from 'react';
import { Rotate3D, Sparkles } from 'lucide-react';
import { invitation } from '../config/content';
import RefusalBauble from './RefusalBauble';
const positions = [{left:'36%',top:'45%'},{left:'63%',top:'53%'},{left:'30%',top:'66%'},{left:'58%',top:'74%'},{left:'76%',top:'83%'}];
export default function ChristmasTree({ selected, onSelect }) {
  const canvasRef=useRef(null), pointer=useRef(0), active=useRef(false), spin=useRef(true);
  const [rotating,setRotating]=useState(true);
  useEffect(()=>{spin.current=rotating;},[rotating]);
  useEffect(()=>{
    const canvas=canvasRef.current,ctx=canvas.getContext('2d');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf, rotation=0,prev=0,w=600,h=700;
    let seed=42;const random=()=>{seed=(seed*16807)%2147483647;return(seed-1)/2147483646;};
    const needles=Array.from({length:innerWidth<650?2400:4200},()=>{const t=random();return{y:110+t*485,r:(10+t*215)*(0.75+random()*.25),a:random()*Math.PI*2,length:3+random()*7,color:random()};});
    const lights=Array.from({length:100},(_,i)=>{const t=i/100;return{y:132+t*452,r:12+t*207,a:t*Math.PI*2*4.8,phase:random()*7};});
    const balls=Array.from({length:24},()=>{const t=.2+random()*.78;return{y:110+t*480,r:(10+t*210)*.97,a:random()*6.28,size:4+random()*4,color:random()>.5?'#af303d':'#d0b477'};});
    const resize=()=>{const dpr=Math.min(devicePixelRatio,1.6);canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);};resize();
    const project=(r,a,y)=>{const z=Math.sin(a+rotation)*r;return{x:300+Math.cos(a+rotation)*r,y:y+z*.115,z};};
    const glow=(x,y,r,color)=>{const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);};
    const draw=time=>{
      const dt=Math.min((time-prev)/1000||.016,.04);prev=time;if(!reduced&&spin.current)rotation+=dt*(active.current?.28:.105);
      ctx.clearRect(0,0,w,h);ctx.save();ctx.translate(pointer.current*6,0);
      glow(300,410,260,'#153e2d88');ctx.fillStyle='#6e4b2b';ctx.fillRect(290,566,20,62);
      // Depth projection makes the entire tree rotate, including its light garland.
      needles.forEach(p=>{p.cos=Math.cos(p.a+rotation);p.z=Math.sin(p.a+rotation)*p.r;p.x=300+p.cos*p.r;p.screenY=p.y+p.z*.115;});
      needles.sort((a,b)=>a.z-b.z);
      needles.forEach(p=>{const brightness=(p.z/p.r+1)*.5;ctx.strokeStyle=p.color>.965?`rgba(217,193,119,${.3+brightness*.5})`:`rgba(${28+brightness*20},${65+brightness*45},${49+brightness*26},${.5+brightness*.45})`;ctx.lineWidth=p.color>.96?1.2:1.6;ctx.beginPath();ctx.moveTo(p.x,p.screenY);ctx.lineTo(p.x+p.cos*p.length,p.screenY+p.length*.5);ctx.stroke();});
      // A continuous golden ribbon wraps around the cone.
      for(let i=0;i<380;i++){const t=i/380;const p=project(10+t*216,t*Math.PI*2*4.8,130+t*455);if(p.z<0)continue;ctx.fillStyle='#b9975380';ctx.beginPath();ctx.arc(p.x,p.y,1.2,0,7);ctx.fill();}
      balls.map(b=>({...b,...project(b.r,b.a,b.y)})).filter(b=>b.z>-20).forEach(b=>{ctx.fillStyle='#bfa66c';ctx.fillRect(b.x-1,b.y-b.size-4,2,4);const g=ctx.createRadialGradient(b.x-2,b.y-3,0,b.x,b.y,b.size);g.addColorStop(0,'#fff2c5');g.addColorStop(.2,b.color);g.addColorStop(1,b.color==='#af303d'?'#551b2d':'#776037');ctx.fillStyle=g;ctx.beginPath();ctx.arc(b.x,b.y,b.size,0,7);ctx.fill();});
      lights.forEach((l,i)=>{const p=project(l.r,l.a,l.y);if(p.z<-20)return;const pulse=reduced?.75:.5+.5*Math.sin(time/650+l.phase);glow(p.x,p.y,active.current?19:12,`rgba(255,202,111,${.2+pulse*.4})`);ctx.fillStyle=i%9===0?'#f4aaa3':i%11===0?'#a8d5d8':'#ffdfa0';ctx.beginPath();ctx.arc(p.x,p.y,1.7+pulse,0,7);ctx.fill();});
      for(let i=0;i<28;i++){const a=i*2.4+(reduced?0:time*.00007);const r=65+i*8;const x=300+Math.cos(a)*r,y=350+Math.sin(a*.7)*240;const alpha=.25+.25*Math.sin(time/1000+i);ctx.fillStyle=`rgba(246,215,147,${alpha})`;ctx.fillRect(x,y,1.8,1.8);}
      ctx.restore();if(!reduced)raf=requestAnimationFrame(draw);
    };
    const start=()=>{cancelAnimationFrame(raf);prev=performance.now();if(!document.hidden)raf=requestAnimationFrame(draw);};start();document.addEventListener('visibilitychange',start);
    return()=>{cancelAnimationFrame(raf);document.removeEventListener('visibilitychange',start);};
  },[]);
  return <section className="tree-section" aria-label="Cây thông chọn ngày hẹn">
    <div className="tree-heading"><span className="little-star">✧</span> MỘT CHIẾC HẸN CẦN TRẦN NGỌC OANH XÁC NHẬNNN <span className="little-star">✧</span></div>
    <div className={`tree-stage ${selected?'has-selection':''}`} onPointerMove={e=>{const rect=e.currentTarget.getBoundingClientRect();pointer.current=(e.clientX-rect.left)/rect.width-.5;}} onPointerEnter={()=>{active.current=true;}} onPointerLeave={()=>{active.current=false;pointer.current=0;}}>
      <div className="tree-aura"/><canvas ref={canvasRef} className="tree-canvas" aria-hidden="true"/>
      <div className="top-star" aria-hidden="true"><span>✦</span><i/></div>
      <div className="tree-annotation"><span>chọn một ngày<br/>mà u rảnh nhé</span><svg viewBox="0 0 80 65"><path d="M8 8Q68 0 56 53m-9-9 9 10 10-8"/></svg></div>
      {invitation.days.map((day,i)=><button key={day} className={`date-bauble bauble-${i} ${selected===day?'selected':''}`} style={{...positions[i],'--delay':`${i*-.8}s`}} onClick={()=>onSelect(day)} aria-label={`Chọn ngày ${day} tháng 12`} aria-pressed={selected===day}><span className="bauble-cap"/><span className="day-number">{day}</span><span className="day-month">THÁNG 12</span>{selected===day&&<span className="bauble-check">✓</span>}</button>)}
      <RefusalBauble/>
      <div className="ground-glow"/><div className="presents" aria-hidden="true"><div className="gift gift-red"><i/><b/></div><div className="gift gift-cream"><i/><b/></div><div className="gift gift-green"><i/><b/></div></div>
      <span className="tree-year">CHRISTMAS {invitation.year}</span>
    </div>
    <div className="tree-controls"><span><Sparkles size={13}/> Chạm vào quả châu để chọn ngày</span><button onClick={()=>setRotating(!rotating)} aria-pressed={rotating} title="Bật hoặc tắt xoay cây"><Rotate3D size={16}/>{rotating?'Đang xoay':'Xoay cây'}</button></div>
  </section>;
}
