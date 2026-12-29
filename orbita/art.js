const tau=Math.PI*2,{sin,cos,pow}=Math
function art(c,k,t=0){
 let ctx=c.getContext('2d'),seed=29,rand=()=> (seed=seed*16807%2147483647)/2147483647
 ctx.save();ctx.scale(c.width/800,c.height/600);ctx.translate(400,300)
 ctx.fillStyle=['#090d15','#041723','#19142e','#29140e'][k];ctx.fillRect(-400,-300,800,600)
 function glow(x,y,r,color){
 let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
 ctx.globalCompositeOperation='lighter'
 if(k){
 let tone=['','#34ebff','#ab80ff','#ff943d'][k]
 glow(80,0,395,tone+'42')
 ctx.lineWidth=.85
 for(let i=0;i<195;i++){
 let a=i/195,b=a*tau+t*.28
 ctx.beginPath()
 for(let j=0;j<=300;j++){
 let u=j/300,x=u*820-410,y
 if(k===1)y=125*sin(6*u+2*a+t*.55)+47*cos(11*u-3*a+t*.37)+200*a-104
 if(k===2){let h=u*tau,r=180+72*cos(h*3+b*2)+37*sin(b)
 x=r*cos(h+.25)+77*sin(b);y=.8*r*sin(h+.25)+65*cos(b)}
 if(k===3){x=(a-.5)*880+90*sin(u*4+a*5+t*.4);y=645*u-310+120*cos(a*9+t*.4);if(j>0&&j%30==0)ctx.lineTo(x+48,y-40)}
 ctx.lineTo(x,y)}
 ctx.strokeStyle=tone;ctx.globalAlpha=.12+.55*pow(cos(b*3),8);ctx.stroke()
 }
 ctx.restore();return
 }
 glow(-70,-55,298,'#ee9a332c')
 for(let i=0;i<1600;i++){
 let x=rand()*800-400,y=rand()*600-300,r=rand()**5*1.7+.38
 ctx.fillStyle=i%2?'#ffdba1':'#cadcff';ctx.globalAlpha=rand()*.69;ctx.fillRect(x,y,r,r)}
 ctx.globalAlpha=1
 function spark(x,y,r){
 glow(x,y,r*7,'#ff8c1c50');glow(x,y,r*2,'#ffae44cc');glow(x,y,r,'#fffade')
 ctx.fillStyle='#fff9df';ctx.beginPath();ctx.arc(x,y,r*.34,0,tau);ctx.fill()}
 function orbit(i,front){
 let angle=[-.37,-.68,.28][i],a=[355,307,330][i],b=[93,125,116][i]
 ctx.save();ctx.rotate(angle)
 ctx.beginPath();ctx.ellipse(0,0,a,b,0,front?0:Math.PI,front?Math.PI:tau);ctx.strokeStyle=['#ffc16d98','#ffd49455','#afbcc650'][i];ctx.lineWidth=.9;ctx.stroke()
 for(let n=0;n<3;n++){let u=(i*1.6+n*2.15+.65+t*.25)%tau;if((u<Math.PI)==front)spark(a*cos(u),b*sin(u),n===0?6:3)}
 ctx.restore()}
 for(let i=0;i<3;i++)orbit(i,false)
 ctx.globalCompositeOperation='source-over'
 ctx.beginPath();ctx.arc(0,0,201,0,tau);ctx.fillStyle='#0a0e16';ctx.fill()
 ctx.globalCompositeOperation='lighter'
 glow(-155,-122,184,'#ffc36a43')
 ctx.rotate(-.32)
 for(let i=-89;i<=89;i++){
 let lat=i*Math.PI/180,cl=cos(lat),count=Math.floor(330*cl)
 for(let j=0;j<count;j++){
 let l=j*Math.PI/count-Math.PI/2,lon=l+t*.17,x=201*cl*sin(l),z=cl*cos(l)
 let w=sin(5*lon+4*lat+2*sin(4*lat+lon))+ .42*cos(12*lat-4*lon)
 let y=201*sin(lat)+z*(23*w+10*sin(lon*3+lat*8))
 let light=pow(1-z,3)*.85+.07+.77*pow(.5+.5*cos(w*3+lat*6+lon),5)+rand()**7*.44
 ctx.globalAlpha=Math.min(1,light);ctx.fillStyle=light>.78?'#ffdb94':light>.35?'#f3a94d':'#be8e58'
 let r=.72+rand()*.9+light*.45;ctx.fillRect(x,y,r,r)
 }}
 ctx.rotate(.32);ctx.globalAlpha=1
 for(let i=0;i<3;i++)orbit(i,true)
 spark(-147,-139,13);spark(137,149,6)
 ctx.restore()
}
