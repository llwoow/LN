'use strict';
const assert=require('node:assert/strict');
const M=require('../courses/automatic-control/frequency-lab.js').frequencyModels();
const near=(a,b,t=1e-8)=>assert(Math.abs(a-b)<t, a+' != '+b);
near(M.step(0).a,1);
for(let i=0;i<4;i++){const z=M.type(i,Math.SQRT2).z;near(z[i%2===0?0:1],0);near(Math.hypot(...z),1/(3*Math.SQRT2**(i+1)));}
near(M.fourth(1/Math.SQRT2).z[0],-40/3);near(M.fourth(Math.sqrt(5)/2).z[1],40/(3*Math.sqrt(5)));near(M.fourth(.00001).z[0],-25,1e-6);
near(M.stability(1.5,2,1/Math.SQRT2)[0],-1);near(M.stability(10,1/9,3)[0],-1);
near(M.margin(2**(-.25)).p,45);near(M.margin(2**(-.25)).w,2**.25);
near(M.asym(8,1,M.configs.bode2.b,.1),38.0617997398);near(M.asym(8,1,M.configs.bode2.b,2),26.0205999133);near(M.asym(100,2,[],10),0);near(M.configs.inversec.actual(1,.05),40-10*Math.log10(1.01));
console.log('Frequency-response numeric checks passed.');
