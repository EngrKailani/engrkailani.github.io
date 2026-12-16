'use strict';
const assert=require('node:assert/strict'),m=require('../research-demo-models.js');
const a=m.segment(20),b=m.segment(110),c=m.segment(220);assert(a.coverage<b.coverage&&b.coverage<c.coverage);assert(b.iou>.95);assert.equal(m.contact(400).peak,4);assert.equal(m.contact(800).peak,8);const x=m.baseline(1),y=m.baseline(-2);assert(Math.abs(x.zero-1)<1e-12);assert(Math.abs(y.zero+2)<1e-12);assert(x.corrected.every((v,i)=>Math.abs(v-y.corrected[i])<1e-10));console.log('PASS synthetic segmentation, contact and baseline models');
