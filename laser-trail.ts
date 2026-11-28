export type LaserPoint={x:number,y:number,time:number};
export const laserLifetime=1600;
export function liveLaserPoints(points:LaserPoint[],now:number){return points.filter(p=>now-p.time<laserLifetime);}
export function paintLaser(ctx:CanvasRenderingContext2D,points:LaserPoint[],now:number){
 if(!points.length)return;ctx.save();ctx.strokeStyle='#ff375f';ctx.fillStyle='#ff375f';ctx.lineWidth=3;ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowColor='#ff375f';ctx.shadowBlur=8;
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(b.time-a.time>160)continue;ctx.globalAlpha=Math.max(0,1-(now-b.time)/laserLifetime);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
 const tip=points.at(-1)!;ctx.globalAlpha=Math.max(0,1-(now-tip.time)/laserLifetime);ctx.beginPath();ctx.arc(tip.x,tip.y,3.5,0,Math.PI*2);ctx.fill();ctx.restore();
}
