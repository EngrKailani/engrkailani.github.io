/* Educational forward kinematics; uses the already tested workbench model. */
(()=>{'use strict';
 const el=document.getElementById('leg-interactive-demo'),model=window.WorkbenchModels;
 if(!el||!model)return;
 const inputs=[...el.querySelectorAll('input[type="range"]')],outputs=[...el.querySelectorAll('output')],poly=el.querySelector('polyline'),joints=[...el.querySelectorAll('[data-demo-joint]')],result=el.querySelector('.portfolio-demo-result');
 function draw(){
  const angles=inputs.map(x=>Number(x.value)),pose=model.forward3(angles,[1.4,1.1,.75]),points=pose.points.map(([x,y])=>[180+48*x,180-48*y]);
  poly.setAttribute('points',points.map(p=>p.join(',')).join(' '));
  joints.forEach((j,i)=>{j.setAttribute('cx',points[i][0]);j.setAttribute('cy',points[i][1])});
  outputs.forEach((o,i)=>{o.value=angles[i]+'°'});
  result.textContent='Endpoint: x = '+pose.x.toFixed(2)+', y = '+pose.y.toFixed(2)+' normalized units; orientation '+pose.theta.toFixed(0)+'°.';
 }
 inputs.forEach(i=>i.addEventListener('input',draw));el.querySelector('button').addEventListener('click',()=>{inputs.forEach((i,n)=>i.value=[35,-55,25][n]);draw()});draw();el.querySelector('.portfolio-demo-live').hidden=false;
})();
