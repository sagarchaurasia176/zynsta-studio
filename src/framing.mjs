// Weight nearby face samples smoothly. Fade to uncropped when confidence disappears.
export function framing(points,time,zoom,aspect=9/16){
  const nearby=points.filter(p=>Math.abs(p[0]-time)<1.25);
  if(!nearby.length)return {transform:'scale('+zoom+')',top:120};
  const weight=p=>Math.cos((time-p[0])*Math.PI/2.5)**2;
  const total=nearby.reduce((s,p)=>s+weight(p),0);
  const mean=k=>nearby.reduce((s,p)=>s+weight(p)*p[k],0)/total;
  const ratio=mean(5)/aspect,amount=Math.min(1,total);
  const containW=Math.min(1,ratio),containH=Math.min(1,1/ratio);
  const cover=Math.max(ratio,1/ratio);
  const fit=Math.min(.78/(mean(3)*containW),.55/(mean(4)*containH));
  const scale=zoom*(1+amount*(Math.max(1,Math.min(cover*1.07,fit))-1));
  const shift=(position,size,target)=>{
    const max=Math.max(0,(size*scale-1)/2);
    return Math.min(max,Math.max(-max,target-.5-(position-.5)*size*scale));
  };
  const x=shift(mean(1),containW,.5),y=shift(mean(2),containH,.39);
  const upper=.5+(mean(2)-mean(4)/2-.5)*scale*containH+y;
  return {transform:'translate('+x*100+'%,'+y*100+'%) scale('+scale+')',top:upper<.24?880:100};
}
