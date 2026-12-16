import { useEffect, useRef } from 'react';
export default function Atmosphere({ burst }) {
  const ref = useRef(null);
  const explode = useRef(false);
  useEffect(() => { if (burst) explode.current = true; }, [burst]);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas.getContext('2d');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w, h, raf, previous = 0, particles = [];
    const snow = Array.from({length: innerWidth < 650 ? 65 : 125}, () => ({x:Math.random(),y:Math.random(),r:Math.random()*1.9+.5,s:Math.random()*.035+.012,phase:Math.random()*7}));
    const resize = () => { w=innerWidth; h=innerHeight; canvas.width=w*Math.min(devicePixelRatio,1.5); canvas.height=h*Math.min(devicePixelRatio,1.5); ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0); };
    resize(); window.addEventListener('resize',resize);
    const frame = time => {
      const dt=Math.min((time-previous)/1000 || .016,.04); previous=time; ctx.clearRect(0,0,w,h);
      snow.forEach(p=>{ if(!reduced) p.y=(p.y+p.s*dt)%1; const x=p.x*w+Math.sin(time/2200+p.phase)*18;ctx.fillStyle=`rgba(245,244,221,${.17+p.r*.12})`;ctx.beginPath();ctx.arc(x,p.y*h,p.r,0,Math.PI*2);ctx.fill(); });
      if(explode.current){explode.current=false; if(!reduced) particles.push(...Array.from({length:100},()=>{const a=Math.random()*Math.PI*2,s=70+Math.random()*220;return{x:w*.65,y:h*.42,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:1,r:1+Math.random()*3};}));}
      particles=particles.filter(p=>p.life>0);particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=65*dt;p.life-=dt*.55;ctx.fillStyle=`rgba(244,204,124,${Math.max(0,p.life)})`;ctx.fillRect(p.x,p.y,p.r,p.r);});
      if(!reduced || particles.length) raf=requestAnimationFrame(frame);
    };
    const start=()=>{cancelAnimationFrame(raf);previous=performance.now();if(!document.hidden)raf=requestAnimationFrame(frame);};start();document.addEventListener('visibilitychange',start);
    return()=>{cancelAnimationFrame(raf);window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',start);};
  },[]);
  return <canvas className="atmosphere" ref={ref} aria-hidden="true"/>;
}
